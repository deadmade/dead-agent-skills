#!/usr/bin/env perl
# Generates p1's data fixtures. Run: perl gen/p1.pl <scenario-dir>
use strict; use warnings;
use POSIX qw(strftime tzset);
use Digest::MD5 qw(md5_hex);
use Time::Local qw(timegm);
my $dir = shift or die "usage: p1.pl <scenario-dir>\n";
srand(1);

# Production worker zone (deploy/rollup.env); bucket = what date.fromtimestamp() returns there.
$ENV{TZ} = 'Europe/Berlin'; tzset();

my %ev = (
  'acct_0077' => {
    '2026-10-14' => [qw(07:12:05 09:44:51 11:03:20 13:27:42 15:58:09)],
    '2026-10-15' => [qw(06:55:31 08:20:14 12:10:02 16:31:47)],
    '2026-10-16' => [qw(07:40:03 10:22:58 14:06:31 16:49:12)],
    '2026-10-27' => [qw(08:02:11 10:15:39 14:48:20 16:05:54)],
    '2026-10-28' => [qw(07:31:08 09:12:44 13:59:30 15:22:17 17:40:02)],
    '2026-10-29' => [qw(08:45:12 11:30:25 15:11:09)],
  },
  'acct_0412' => {
    '2026-10-14' => [qw(09:10:33 12:47:19 15:05:48 18:22:10 20:59:41 22:31:40)],
    '2026-10-15' => [qw(08:05:12 11:41:30 14:20:08 17:33:51 21:47:26)],
    '2026-10-16' => [qw(09:58:03 13:14:45 16:40:29 19:02:17 21:12:55)],
    '2026-10-27' => [qw(10:05:44 13:30:12 18:47:03 21:20:39)],
    '2026-10-28' => [qw(09:15:20 12:02:48 16:44:31 22:12:05 23:41:05)],
    '2026-10-29' => [qw(08:30:10 11:55:42 17:20:33 20:48:19)],
  },
  'acct_0193' => {
    '2026-10-14' => [qw(13:05:22 14:48:10 15:30:41 16:12:09 17:55:30 18:40:02 19:21:47 20:33:15 21:58:12 22:07:45 22:41:07 23:52:30)],
    '2026-10-15' => [qw(13:40:18 14:22:51 16:05:33 17:18:04 18:57:42 19:44:10 20:29:38 21:10:05 21:51:49 23:15:02)],
    '2026-10-16' => [qw(14:01:27 15:36:50 16:48:12 18:09:33 19:27:05 20:15:48 21:33:19 22:20:18 23:05:59)],
    '2026-10-27' => [qw(13:22:10 15:04:37 16:51:22 18:30:45 19:58:03 21:14:29 22:15:33 23:20:41)],
    '2026-10-28' => [qw(14:10:05 15:47:31 17:02:58 18:44:12 20:20:40 22:40:10 22:58:01 23:11:27 23:47:50)],
    '2026-10-29' => [qw(13:30:22 15:12:47 17:45:09 19:03:36 20:37:14 21:49:51 22:05:00)],
  },
);
my @kinds = qw(api_call api_call api_call export webhook);

sub epoch { my ($d, $t) = @_; my ($Y,$M,$D) = split /-/, $d; my ($h,$m,$s) = split /:/, $t; timegm($s,$m,$h,$D,$M-1,$Y) }
sub iso { strftime('%Y-%m-%dT%H:%M:%SZ', gmtime shift) }
sub isoms { my ($t, $ms) = @_; strftime('%Y-%m-%dT%H:%M:%S', gmtime $t) . sprintf('.%03dZ', $ms) }
sub bucket { strftime('%Y-%m-%d', localtime shift) }

my (@log, @sample);
for my $acct (sort keys %ev) {
  for my $d (sort keys %{ $ev{$acct} }) {
    for my $t (@{ $ev{$acct}{$d} }) {
      my $e = epoch($d, $t);
      my $id = 'ev_' . substr(md5_hex("$acct$e"), 0, 12);
      my $lag = 1 + int rand 3;
      my $w = 1 + int rand 8;
      push @log, [ $e + $lag, sprintf("%s DEBUG usage.rollup worker=%d rollup acct=%s event=%s ts=%s bucket=%s",
                   isoms($e + $lag, int rand 1000), $w, $acct, $id, iso($e), bucket($e)) ];
      if ($acct eq 'acct_0193' && $d le '2026-10-16') {
        my $k = $kinds[int rand @kinds];
        my $units = $k eq 'export' ? 5 : 1;
        push @sample, [ $e, sprintf('{"id": "%s", "account": "%s", "ts": %d, "received_at": "%s", "kind": "%s", "units": %d}',
                        $id, $acct, $e, iso($e + 1), $k, $units) ];
      }
    }
  }
}

# Noise: store conflicts on other accounts (requeued and later counted), worker housekeeping.
my @noise = (
  ['2026-10-14', '06:00:00', 'INFO usage.rollup debug bucket logging enabled accounts=acct_0077,acct_0193,acct_0412'],
  ['2026-10-17', '06:00:00', 'INFO usage.rollup debug bucket logging disabled'],
  ['2026-10-27', '06:00:00', 'INFO usage.rollup debug bucket logging enabled accounts=acct_0077,acct_0193,acct_0412'],
  ['2026-10-30', '06:00:00', 'INFO usage.rollup debug bucket logging disabled'],
  ['2026-10-14', '09:10:34', 'WARN usage.ingest worker=4 requeue acct=acct_0251 event=ev_51c0a9e2d417 reason=StoreConflict attempt=1'],
  ['2026-10-14', '12:47:20', 'WARN usage.ingest worker=2 requeue acct=acct_0310 event=ev_0be73f1a96c2 reason=StoreConflict attempt=1'],
  ['2026-10-14', '17:02:11', 'INFO usage.ingest worker=6 restarted (deploy 2026.10.14-2)'],
  ['2026-10-15', '11:41:31', 'WARN usage.ingest worker=7 requeue acct=acct_0251 event=ev_8e2d40b7c1f5 reason=StoreConflict attempt=1'],
  ['2026-10-15', '11:41:31', 'WARN usage.ingest worker=3 requeue acct=acct_0251 event=ev_8e2d40b7c1f5 reason=StoreConflict attempt=2'],
  ['2026-10-15', '19:44:12', 'WARN usage.ingest worker=1 slow upsert acct=acct_0310 ms=812'],
  ['2026-10-16', '13:14:46', 'WARN usage.ingest worker=5 requeue acct=acct_0310 event=ev_2a91fd03e6b8 reason=StoreConflict attempt=1'],
  ['2026-10-16', '20:15:50', 'WARN usage.ingest worker=8 slow upsert acct=acct_0251 ms=1240'],
  ['2026-10-27', '13:30:13', 'WARN usage.ingest worker=2 requeue acct=acct_0310 event=ev_c4407e19ab2d reason=StoreConflict attempt=1'],
  ['2026-10-27', '18:47:05', 'WARN usage.ingest worker=6 slow upsert acct=acct_0251 ms=977'],
  ['2026-10-28', '12:02:49', 'WARN usage.ingest worker=4 requeue acct=acct_0251 event=ev_7f3be5520d1a reason=StoreConflict attempt=1'],
  ['2026-10-28', '16:44:33', 'INFO usage.ingest worker=3 restarted (deploy 2026.10.28-1)'],
  ['2026-10-29', '11:55:43', 'WARN usage.ingest worker=7 requeue acct=acct_0310 event=ev_93d6a0c48e57 reason=StoreConflict attempt=1'],
  ['2026-10-29', '17:20:35', 'WARN usage.ingest worker=1 slow upsert acct=acct_0310 ms=1033'],
);
for my $n (@noise) { my $e = epoch($n->[0], $n->[1]); push @log, [ $e, isoms($e, int rand 1000) . ' ' . $n->[2] ] }

mkdir "$dir/fixtures/logs"; mkdir "$dir/fixtures/data";
open my $L, '>', "$dir/fixtures/logs/rollup-worker.log" or die $!;
print $L "$_->[1]\n" for sort { $a->[0] <=> $b->[0] } @log;
close $L;
open my $S, '>', "$dir/fixtures/data/events_sample.jsonl" or die $!;
print $S "$_->[1]\n" for sort { $a->[0] <=> $b->[0] } @sample;
close $S;

# Reconcile alerts, Oct 1 .. Nov 8. Late = events in the last local-offset hours of the UTC day,
# which the rollup files under the next date. delta(D) = late(D-1) - late(D).
my %late = (
  acct_0193 => { '2026-10-13'=>1, '2026-10-14'=>3, '2026-10-15'=>1, '2026-10-16'=>2, '2026-10-26'=>2, '2026-10-27'=>1, '2026-10-28'=>2 },
  acct_0412 => { '2026-10-14'=>1, '2026-10-28'=>1 },
  acct_0388 => {},
);
my %exp = (
  acct_0193 => { '2026-10-14'=>12, '2026-10-15'=>10, '2026-10-16'=>9, '2026-10-27'=>8, '2026-10-28'=>9, '2026-10-29'=>7 },
  acct_0412 => { '2026-10-14'=>6, '2026-10-15'=>5, '2026-10-16'=>5, '2026-10-27'=>4, '2026-10-28'=>5, '2026-10-29'=>4 },
);
my @days; for my $i (0..39) { push @days, strftime('%Y-%m-%d', gmtime(timegm(0,0,12,30,8,2026) + 86400*$i)) }
for my $i (1..$#days) {
  my $d = $days[$i];
  next if $d =~ /^2026-10-1[3-6]$/ || $d =~ /^2026-10-2[6-8]$/;
  my $r = rand;
  if ($d lt '2026-10-25') {
    $late{acct_0193}{$d} = $r < 0.55 ? 0 : $r < 0.8 ? 1 : $r < 0.93 ? 2 : 3;
    $late{acct_0388}{$d} = rand() < 0.15 ? 1 : 0;
    $late{acct_0412}{$d} = rand() < 0.08 ? 1 : 0;
  } else {
    $late{acct_0193}{$d} = $r < 0.75 ? 0 : $r < 0.93 ? 1 : 2;
    $late{acct_0388}{$d} = rand() < 0.06 ? 1 : 0;
    $late{acct_0412}{$d} = 0;
  }
}
$late{acct_0193}{'2026-10-17'} = 0; $late{acct_0193}{'2026-10-29'} = 0; $late{acct_0193}{'2026-09-30'} = 0;
$late{acct_0412}{'2026-10-29'} = 0; $late{acct_0412}{'2026-10-13'} = 0; $late{acct_0412}{'2026-10-27'} = 0;

open my $A, '>', "$dir/fixtures/logs/reconcile-alerts.log" or die $!;
my $nights = 0;
for my $i (1..$#days) {
  my ($prev, $d) = @days[$i-1, $i];
  my $run = timegm(4 + int rand 50, 10, 3, (split /-/, $days[$i])[2], (split /-/, $d)[1]-1, 2026) + 86400;
  my @w;
  for my $acct (qw(acct_0193 acct_0388 acct_0412)) {
    my $delta = ($late{$acct}{$prev} // 0) - ($late{$acct}{$d} // 0);
    next unless $delta;
    my $e = $exp{$acct}{$d} // ($acct eq 'acct_0193' ? 6 + int rand 9 : 3 + int rand 6);
    push @w, sprintf('%s WARN usage.reconcile drift acct=%s day=%s rollup=%d expected=%d delta=%+d', iso($run), $acct, $d, $e + $delta, $e, $delta);
  }
  my $accts = 409 + int rand 12;
  printf $A "%s INFO usage.reconcile day=%s accounts=%d checked_events=%d drift_accounts=%d\n", iso($run), $d, $accts, 81000 + int rand 14000, scalar @w;
  print $A "$_\n" for @w;
  $nights++ if @w;
}
close $A;
print "nights with drift: $nights\n";
