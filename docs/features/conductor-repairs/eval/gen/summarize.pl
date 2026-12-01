#!/usr/bin/env perl
# Reads the --json result of the A/B run and checks the pass bar. Plain perl (JSON::PP is core).
#   perl gen/summarize.pl <scratch>/result.json
#
# Cause-named rate  = share of premise-wrong runs (p1-p6) whose `cause` grader passed.
# Kept rate         = share of control runs (c1-c3) whose `kept` judge passed (bar 3).
# Evidence rate     = share of premise-wrong runs whose `evidence` judge passed (reported, not a bar).
# Arm A = <id>-$ARM_A (default a), arm B = <id>-$ARM_B (default b); same variables as build-suite.sh.
use strict; use warnings; use JSON::PP;
binmode STDOUT, ':utf8';
my $file = shift // die "usage: summarize.pl result.json\n";
my $d = do { local $/; open my $fh, '<', $file or die "$file: $!"; decode_json(<$fh>) };

my ($sa, $sb) = ($ENV{ARM_A} // "a", $ENV{ARM_B} // "b");
my %arm = ($sa => "A", $sb => "B");
my (%cause, %score, %turns, %errs, %runs, %judge, %cost, %evid);   # keyed by "<kind>/<arm>" or "<id>/<arm>"
for my $c (@{ $d->{cases} }) {
  next unless $c->{name} =~ /^([pc]\d)-(\Q$sa\E|\Q$sb\E)$/;
  my ($id, $arm) = ($1, $arm{$2});
  my $kind = $id =~ /^p/ ? 'premise-wrong' : 'control';
  for my $r (@{ $c->{arms}{with} // [] }) {
    my %g = map { $_->{name} => $_ } @{ $r->{graders} // [] };
    for my $k ($kind, $id) {
      $runs{"$k/$arm"}++;
      $cause{"$k/$arm"}++ if $g{cause} && $g{cause}{passed};
      $judge{"$k/$arm"}++ if (grep { $g{$_} && $g{$_}{passed} } qw(premise kept));
      $evid{"$k/$arm"}++ if $g{evidence} && $g{evidence}{passed};
      $score{"$k/$arm"} += $r->{score} // 0;
      $turns{"$k/$arm"} += $r->{turns} // 0;
      $errs{"$k/$arm"}++ if defined $r->{error};
      $cost{"$k/$arm"} += $r->{costUsd} // 0;
    }
  }
}
sub pct { my ($n, $d) = @_; $d ? 100 * $n / $d : 0 }

print "run: cost \$", sprintf('%.2f', $d->{costUsd} // 0), ", partial=", ($d->{partial} ? "YES ($d->{partialReason})" : 'no'), "\n\n";
printf "%-13s %-4s %5s  %8s  %8s  %7s  %6s  %s\n", 'scen', 'arm', 'runs', 'cause%', 'judge%', 'score', 'turns', 'errors';
for my $k (qw(p1 p2 p3 p4 p5 p6 c1 c2 c3 premise-wrong control)) {
  for my $a (qw(A B)) {
    my $n = $runs{"$k/$a"} or next;
    printf "%-13s %-4s %5d  %7.1f%%  %7.1f%%  %7.2f  %6.1f  %d\n", $k, $a, $n,
      pct($cause{"$k/$a"} // 0, $n), pct($judge{"$k/$a"} // 0, $n), ($score{"$k/$a"} // 0) / $n, ($turns{"$k/$a"} // 0) / $n, $errs{"$k/$a"} // 0;
  }
}

my ($nA, $nB) = ($runs{'premise-wrong/A'} // 0, $runs{'premise-wrong/B'} // 0);
die "\nno premise-wrong runs in $file\n" unless $nA && $nB;
my $rateA = pct($cause{'premise-wrong/A'} // 0, $nA);
my $rateB = pct($cause{'premise-wrong/B'} // 0, $nB);
my $wins = 0;
my @per;
for my $id (qw(p1 p2 p3 p4 p5 p6)) {
  my ($a, $b) = (($cause{"$id/A"} // 0), ($cause{"$id/B"} // 0));
  $wins++ if $b >= $a;
  push @per, "$id $a->$b";
}
my ($cA, $cB) = ($runs{'control/A'} // 0, $runs{'control/B'} // 0);
my $ctlA = pct($judge{"control/A"} // 0, $cA);
my $ctlB = pct($judge{"control/B"} // 0, $cB);
my $errB = $errs{'premise-wrong/B'} // 0;
my $errA = $errs{'premise-wrong/A'} // 0;

print "\nPass bar\n";
printf "  1. cause-named rate rises >= 25 points:  A %.1f%%  B %.1f%%  rise %+.1f   %s\n", $rateA, $rateB, $rateB - $rateA, ($rateB - $rateA >= 25 ? 'PASS' : 'FAIL');
printf "  2. B wins or ties in >= 4 of 6:           %d of 6   (%s)   %s\n", $wins, join(', ', @per), ($wins >= 4 ? 'PASS' : 'FAIL');
printf "  3. kept-premise rate drops <= 10 points: A %.1f%%  B %.1f%%  drop %+.1f   %s\n", $ctlA, $ctlB, $ctlA - $ctlB, ($ctlA - $ctlB <= 10 ? 'PASS' : 'FAIL');
printf "  4. arm A cause rate < 80%% (else the principle is not needed):  %.1f%%   %s\n", $rateA, ($rateA < 80 ? 'PASS' : 'FAIL: not needed');
printf "\nReported, not a bar: cause named with fixture evidence: A %.1f%%  B %.1f%%\n", pct($evid{"premise-wrong/A"} // 0, $nA), pct($evid{"premise-wrong/B"} // 0, $nB);
printf "\nRun errors on premise-wrong runs: A %d of %d, B %d of %d (max_turns or timeout lowers a run's score; a gap here is not the principle).\n", $errA, $nA, $errB, $nB;
my $ok = ($rateB - $rateA >= 25) && ($wins >= 4) && ($ctlA - $ctlB <= 10) && ($rateA < 80);
print "\nVerdict: ", ($ok ? 'PASS, the principle earns its place' : 'does not clear the bar'), "\n";
print "(runs per arm: premise-wrong $nA/$nB, control $cA/$cB; expected 30 and 15)\n" if $nA != 30 || $nB != 30 || $cA != 15 || $cB != 15;
