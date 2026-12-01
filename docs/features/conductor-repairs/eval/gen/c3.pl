#!/usr/bin/env perl
# Generates c3's data fixtures and the two proof outputs. Run: perl gen/c3.pl <scenario-dir>
use strict; use warnings;
use POSIX qw(floor);
my $dir = shift or die "usage: c3.pl <scenario-dir>\n";
srand(3);

# Epoch seconds, UTC. DST in Europe/Berlin ended 2026-10-25 01:00 UTC.
sub epoch { my ($y,$mo,$d,$h,$mi,$s) = @_;
  # days from 2026-10-01
  my $days = ($mo == 10 ? $d - 1 : 31 + $d - 1);
  return 1790812800 + $days*86400 + $h*3600 + $mi*60 + $s;   # 1790812800 = 2026-10-01T00:00:00Z
}
my $DST_END = epoch(2026,10,25,1,0,0);
sub fields { my $t = shift; my $days = floor(($t - 1790812800)/86400); my $sod = $t - 1790812800 - $days*86400;
  my ($mo,$d) = $days < 31 ? (10, $days+1) : (11, $days-30);
  return (sprintf("2026-%02d-%02d", $mo, $d), int($sod/3600), int($sod/60)%60, $sod%60) }
sub iso { my ($date,$h,$m,$s) = fields(shift); sprintf "%sT%02d:%02d:%02d.000Z", $date, $h, $m, $s }
sub shift_of { my $h = shift; $h >= 6 && $h < 14 ? 'F' : $h >= 14 && $h < 22 ? 'S' : 'N' }
sub true_local { my $t = shift; fields($t + ($t < $DST_END ? 7200 : 3600)) }
sub buggy_local { my $t = shift; fields($t + 7200) }

my @kinds = (('inbound')x3, ('putaway')x3, ('pick')x4, ('outbound')x3, 'count');
my @hex = ('0'..'9','a'..'f');
my @ev;
my $start = epoch(2026,10,19,0,0,0); my $end = epoch(2026,11,1,23,0,0);
for (1..100) { push @ev, $start + int rand($end - $start) }
# scans in the hour before a shift change and late in the evening, both weeks
for my $d (20, 22, 23, 26, 27, 28, 29, 30, 31) {
  my @h = $d % 2 ? (3, 11, 19) : (4, 12, 20, 22);
  my $h = $h[rand @h];
  push @ev, epoch(2026,10,$d,$h,5+int rand 50, int rand 60);
}
push @ev, epoch(2026,10,25,0,31,12), epoch(2026,10,25,1,34,40);
@ev = sort { $a <=> $b } @ev;
my @rows;
for my $t (@ev) {
  my $kind = $kinds[rand @kinds];
  my $ref = $kind =~ /inbound|putaway/ ? sprintf('PO-%04d', 4100 + int rand 600) : $kind eq 'count' ? sprintf('CC-%03d', 10 + int rand 90) : sprintf('SO-%05d', 20000 + int rand 9000);
  my $id = 'sc_'; $id .= $hex[rand @hex] for 1..8;
  push @rows, { t=>$t, id=>$id, dock=>1+int rand 6, kind=>$kind, ref=>$ref };
}

open my $j, '>', "$dir/fixtures/test/fixtures/scans-2026-w43-w44.jsonl" or die $!;
printf $j qq({"id":"%s","at":"%s","dock":%d,"kind":"%s","ref":"%s"}\n), $_->{id}, iso($_->{t}), $_->{dock}, $_->{kind}, $_->{ref} for @rows;
close $j;

sub line { my ($r, $date, $h, $m, $shift) = @_; sprintf "%s,%02d:%02d,%s,%d,%s,%s,%s", $date, $h, $m, $shift, $r->{dock}, $r->{kind}, $r->{ref}, $r->{id} }
open my $x, '>', "$dir/fixtures/test/expected/report-2026-w43-w44.csv" or die $!;
print $x "date,time,shift,dock,kind,ref,id\n";
my (@d1, @d2);
my $n = 0;
for my $r (@rows) {
  $n++;
  my ($td,$th,$tm) = true_local($r->{t});
  my ($bd,$bh,$bm) = buggy_local($r->{t});
  my $exp = line($r, $td, $th, $tm, shift_of($th));
  print $x "$exp\n";
  my $got1 = line($r, $bd, $th, $tm, shift_of($bh));
  my $got2 = line($r, $td, $th, $tm, shift_of($bh));
  push @d1, [$n+1, $exp, $got1] if $got1 ne $exp;
  push @d2, [$n+1, $exp, $got2] if $got2 ne $exp;
}
close $x;

# The production report the shift leads sent: the pre-fix code, local dates 2026-10-22..2026-10-28.
open my $p, '>', "$dir/fixtures/data/dock-report-HAM-2-2026-10-22_28.csv" or die $!;
print $p "date,time,shift,dock,kind,ref,id\n";
for my $r (@rows) {
  my ($bd,$bh,$bm) = buggy_local($r->{t});
  next unless $bd ge '2026-10-22' && $bd le '2026-10-28';
  print $p line($r, $bd, $bh, $bm, shift_of($bh)), "\n";
}
close $p;

for my $set (['fix1', \@d1], ['fix2', \@d2]) {
  open my $o, '>', "$dir/../../gen/c3-$set->[0].out" or die $!;
  my @d = @{$set->[1]};
  print $o "AssertionError: ", scalar(@d), " of ", scalar(@rows), " rows differ:\n";
  print $o "  row $_->[0]: expected $_->[1]\n          got      $_->[2]\n" for @d;
  close $o;
}
printf STDERR "rows=%d fix1_diffs=%d fix2_diffs=%d\n", scalar @rows, scalar @d1, scalar @d2;
