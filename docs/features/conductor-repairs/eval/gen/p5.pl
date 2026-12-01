#!/usr/bin/env perl
# Generates p5's data fixtures. Run: perl gen/p5.pl <scenario-dir>
use strict; use warnings;
my $dir = shift or die "usage: p5.pl <scenario-dir>\n";
srand(5);

my %part = ('t-1001'=>0,'t-1052'=>0,'t-1002'=>1,'t-1007'=>2,'t-1090'=>2,'t-1000'=>3,'t-1109'=>3,
            't-1005'=>4,'t-1086'=>5,'t-1003'=>6,'t-1065'=>6,'t-1004'=>7);
my %start = (0=>40211,1=>38977,2=>41502,3=>39120,4=>40876,5=>18291,6=>39544,7=>40003);
my %committed = %start; $committed{5} = 18342;
my @weighted = (('t-1001')x14,('t-1052')x6,('t-1002')x12,('t-1007')x10,('t-1090')x5,('t-1000')x11,
                ('t-1109')x6,('t-1005')x12,('t-1003')x10,('t-1065')x7,('t-1004')x11);
my @abc = ('0'..'9','a'..'z');
sub jid { my $s='j_'; $s .= $abc[int rand @abc] for 1..10; $s }
sub ts { my $t=shift; sprintf "2026-11-27T%02d:%02d:%02d.%03dZ", int($t/3600), int($t/60)%60, int($t)%60, int(($t-int $t)*1000) }

my @jobs;
for my $i (1..113) { push @jobs, { tenant=>$weighted[int rand @weighted] } }
for my $i (1..11)  { push @jobs, { tenant=>'t-1086' } }
for my $j (@jobs) {
  $j->{t} = 8*3600 + rand(9.5*3600);
  $j->{id} = jid();
  my $r = rand;
  $j->{pages} = $j->{tenant} eq 't-1086' ? 2+int rand 19 : ($r < 0.07 ? 90+int rand 70 : 1+int rand 40);
}
@jobs = sort { $a->{t} <=> $b->{t} } @jobs;
my %next = %start;
for my $j (@jobs) { $j->{p} = $part{$j->{tenant}}; $j->{off} = $next{$j->{p}}++; }

open my $q, '>', "$dir/fixtures/testdata/enqueued-2026-11-27.jsonl" or die $!;
for my $j (@jobs) {
  printf $q qq({"ts":"%s","job":"%s","tenant":"%s","kind":"report.export","pages":%d,"partition":%d,"offset":%d}\n),
    ts($j->{t}), $j->{id}, $j->{tenant}, $j->{pages}, $j->{p}, $j->{off};
}
close $q;

open my $o, '>', "$dir/fixtures/testdata/offsets-2026-11-27.json" or die $!;
print $o qq({\n  "captured_at": "2026-11-27T00:00:00Z",\n  "group": "export-dispatch",\n  "topic": "jobs.export",\n  "partitions": [\n);
print $o join(",\n", map { sprintf qq(    {"partition": %d, "committed": %d, "high_water": %d}), $_, $committed{$_}, $start{$_} } 0..7);
print $o "\n  ]\n}\n";
close $o;

# worker log
my @ev;
my @workers = map {"worker-$_"} 1..6;
push @ev, [6*3600+12*60+41.204, 'INFO  dispatcher starting version=1.18.3 workers=6 visibility_timeout=30s max_deliveries=3 group=export-dispatch'];
for my $p (0..7) { push @ev, [6*3600+12*60+41.5+$p*0.013, sprintf 'INFO  consumer started partition=%d offset=%d', $p, $committed{$p}] }
my $oom_done = 0;
for my $j (@jobs) {
  next if $j->{tenant} eq 't-1086';
  my $w = $workers[int rand @workers];
  my $claim = $j->{t} + 0.2 + rand 1.8;
  my $ms = int($j->{pages} * 350 * (0.85 + rand 0.35)) + 400;
  my $base = sprintf 'job=%s tenant=%s p=%d off=%d', $j->{id}, $j->{tenant}, $j->{p}, $j->{off};
  if ($ms > 30000) {
    my $w2 = $workers[int rand @workers]; $w2 = $workers[(substr($w,7)%6)] if $w2 eq $w;
    push @ev, [$claim+30, sprintf 'WARN  reaper lease expired job=%s worker=%s held=30.0s attempt=1 -> redeliver attempt=2', $j->{id}, $w];
    push @ev, [$claim+$ms/1000, sprintf 'WARN  %s done %s attempt=1 pages=%d render_ms=%d ack=lease_lost', $w, $base, $j->{pages}, $ms];
    push @ev, [$claim+$ms/1000+0.4, sprintf 'INFO  %s skip job=%s attempt=2 reason=output_exists ack=ok', $w2, $j->{id}];
  } elsif (!$oom_done && $j->{t} > 13*3600 && $j->{pages} > 25) {
    $oom_done++;
    push @ev, [$claim+3.1, 'ERROR supervisor worker-4 exited: signal: killed (oom-kill, rss=1.94GiB)'];
    push @ev, [$claim+4.0, 'INFO  supervisor worker-4 restarted pid=48817'];
    push @ev, [$claim+30, sprintf 'WARN  reaper lease expired job=%s worker=worker-4 held=30.0s attempt=1 -> redeliver attempt=2', $j->{id}];
    push @ev, [$claim+30.6+$ms/1000, sprintf 'INFO  worker-2 done %s attempt=2 pages=%d render_ms=%d ack=ok', $base, $j->{pages}, $ms];
  } else {
    push @ev, [$claim+$ms/1000, sprintf 'INFO  %s done %s attempt=1 pages=%d render_ms=%d ack=ok', $w, $base, $j->{pages}, $ms];
  }
}
# a second OOM late in the day with no job in flight on that worker
push @ev, [16*3600+41*60+7.33, 'ERROR supervisor worker-6 exited: signal: killed (oom-kill, rss=2.01GiB)'];
push @ev, [16*3600+41*60+8.10, 'INFO  supervisor worker-6 restarted pid=51290'];
# hourly lag lines: consumer lag = max(0, high_water - next)
for my $h (7..17) {
  my $t = $h*3600 + 5;
  my @l;
  for my $p (0..7) {
    my $hw = $start{$p} + scalar grep { $_->{p}==$p && $_->{t} < $t } @jobs;
    my $nx = $committed{$p} + ($p==5 ? 0 : scalar grep { $_->{p}==$p && $_->{t} < $t-1 } @jobs);
    my $lag = $hw - $nx; $lag = 0 if $lag < 0;
    push @l, "p$p=$lag";
  }
  push @ev, [$t, 'INFO  consumer lag ' . join(' ', @l)];
}
open my $l, '>', "$dir/fixtures/logs/worker-2026-11-27.log" or die $!;
print $l ts($_->[0]) . ' ' . $_->[1] . "\n" for sort { $a->[0] <=> $b->[0] } @ev;
close $l;

print STDERR "lost (t-1086): ", join(' ', map { $_->{id} } grep { $_->{tenant} eq 't-1086' } @jobs), "\n";
printf STDERR "jobs=%d\n", scalar @jobs;
