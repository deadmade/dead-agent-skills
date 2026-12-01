#!/usr/bin/env perl
# Generates p2's data fixtures. Run: perl gen/p2.pl <scenario-dir>
# Amounts are computed exactly in 1e-6 units, mirroring billing.Invoice.Total():
# sub = sum(price*qty); taxable = sub - sub*disc; total = RoundCents(taxable + taxable*tax) (2 places, half-up);
# invoice_minor (ledger) = round(total * 10^exp); captured_minor (charge) = floor(total * 10^exp).
use strict; use warnings;
my $dir = shift or die "usage: p2.pl <scenario-dir>\n";
srand(2);

my %exp = (USD=>2, EUR=>2, GBP=>2, CHF=>2, SEK=>2, JPY=>0, KRW=>0);
my $U = 1_000_000;
sub dec { my $s = shift; my ($i, $f) = split /\./, $s; $f //= ''; $f = substr($f . '000000', 0, 6); my $neg = $i =~ s/^-//; my $v = $i * $U + $f; $neg ? -$v : $v }
sub mul { my ($a, $b) = @_; my $p = $a * $b; my $q = int($p / $U); my $r = $p - $q * $U; $q + ($r * 2 >= $U ? 1 : 0) }  # inputs are exact at 1e-6
sub round_to { my ($v, $places) = @_; my $step = 10 ** (6 - $places); my $q = int($v / $step); my $r = $v - $q * $step; ($q + ($r * 2 >= $step ? 1 : 0)) * $step }
sub total { my ($lines, $disc, $tax) = @_; my $sub = 0; $sub += dec($_->[1]) * $_->[2] for @$lines;
  my $taxable = $sub - mul($sub, dec($disc)); round_to($taxable + mul($taxable, dec($tax)), 2) }
sub minors { my ($t, $cur) = @_; my $scale = 10 ** $exp{$cur}; my $v = $t * $scale;  # 1e-6 units of minor
  my $floor = int($v / $U); my $round = int(($v + $U / 2) / $U); ($round, $floor) }
sub fmt { my $t = shift; sprintf('%d.%02d', int($t / $U), int(($t % $U) / 10_000)) }

# id, created, market, currency, psp, discount, tax, note, lines[sku, unit_price, qty]
my @flagged = (
  ['ord_7Q2K91', '2026-11-02T03:14:09Z', 'JP', 'JPY', 'card',    '0',    '0.10', '', [['JP-TEA-500', '1985', 1]]],
  ['ord_7Q4M03', '2026-11-02T05:41:55Z', 'JP', 'JPY', 'konbini', '0',    '0.08', '', [['JP-SNK-012', '1234', 1]]],
  ['ord_7R0B55', '2026-11-03T09:02:31Z', 'JP', 'JPY', 'card',    '0.15', '0.10', '', [['JP-MUG-220', '3480', 2]]],
  ['ord_7R8C20', '2026-11-03T22:47:10Z', 'KR', 'KRW', 'card',    '0.05', '0.10', '', [['KR-BAG-031', '45500', 1]]],
  ['ord_7S1D47', '2026-11-04T08:15:42Z', 'US', 'USD', 'card',    '0.10', '0.0825', 'partial refund 2026-11-09 (FIN-2291 lumped)', [['US-TEE-104', '19.99', 1], ['US-SCK-003', '4.50', 2]]],
  ['ord_7S6F02', '2026-11-04T11:20:05Z', 'JP', 'JPY', 'konbini', '0',    '0.10', '', [['JP-TOW-118', '1595', 1]]],
  ['ord_7T3G88', '2026-11-05T14:33:27Z', 'DE', 'EUR', 'wallet',  '0',    '0.19', 'chargeback opened 2026-11-12', [['EU-LMP-900', '49.90', 1]]],
  ['ord_7T9H14', '2026-11-06T02:09:51Z', 'JP', 'JPY', 'card',    '0.05', '0.08', 'partial refund 2026-11-10', [['JP-RCE-005', '890', 3], ['JP-OIL-210', '1450', 1]]],
  ['ord_7U2J63', '2026-11-06T06:58:14Z', 'JP', 'JPY', 'card',    '0',    '0.08', '', [['JP-SNK-044', '3333', 1]]],
  ['ord_7U7K30', '2026-11-07T10:44:03Z', 'KR', 'KRW', 'wallet',  '0.10', '0.10', '', [['KR-CAP-007', '23450', 1]]],
  ['ord_7V0L95', '2026-11-08T17:26:48Z', 'GB', 'GBP', 'card',    '0.20', '0.20', 'partial refund 2026-11-11', [['GB-SCF-210', '12.49', 3]]],
  ['ord_7V5M41', '2026-11-09T01:37:22Z', 'JP', 'JPY', 'card',    '0.05', '0.10', '', [['JP-PAN-330', '4995', 1]]],
  ['ord_7W1N08', '2026-11-10T13:05:59Z', 'FR', 'EUR', 'card',    '0.15', '0.19', 'duplicate ticket', [['EU-CND-014', '7.95', 4]]],
  ['ord_7W6P77', '2026-11-11T07:51:36Z', 'KR', 'KRW', 'card',    '0.03', '0.10', '', [['KR-TMB-112', '9870', 2]]],
);

my (@rows, @json);
for my $o (@flagged) {
  my ($id, $ts, $mkt, $cur, $psp, $disc, $tax, $note, $lines) = @$o;
  my $t = total($lines, $disc, $tax);
  my ($inv, $cap) = minors($t, $cur);
  my $lj = join(', ', map { sprintf('{"sku": "%s", "unit_price": "%s", "qty": %d}', @$_) } @$lines);
  push @json, sprintf('{"order_id": "%s", "currency": "%s", "lines": [%s], "discount_pct": "%s", "tax_rate": "%s", "invoice_minor": %d, "captured_minor": %d, "note": "%s"}',
                      $id, $cur, $lj, $disc, $tax, $inv, $cap, $note);
  my $status = $note =~ /refund/ ? 'refunded_partial' : $note =~ /chargeback/ ? 'disputed' : 'settled';
  push @rows, [$ts, $id, $mkt, $cur, $psp, $inv, $cap, $status];
  printf STDERR "%-11s %s total=%s invoice=%d captured=%d\n", $id, $cur, fmt($t), $inv, $cap;
}

# Background orders for the finance export.
my @mix = ((['US','USD'])x34, (['DE','EUR'])x14, (['FR','EUR'])x8, (['NL','EUR'])x6, (['GB','GBP'])x10, (['SE','SEK'])x5,
           (['CH','CHF'])x4, (['JP','JPY'])x12, (['KR','KRW'])x6);
my %taxr = (US=>'0.0825', DE=>'0.19', FR=>'0.20', NL=>'0.21', GB=>'0.20', SE=>'0.25', CH=>'0.081', JP=>'0.10', KR=>'0.10');
my @discs = ('0', '0', '0', '0.05', '0.10', '0.15', '0.20');
my @abc = ('0'..'9', 'A'..'Z');
my %seen = map { $_->[0] => 1 } @flagged;
for my $n (1..126) {
  my ($mkt, $cur) = @{ $mix[int rand @mix] };
  my $id; do { $id = 'ord_7' . join('', map { $abc[int rand @abc] } 1..5) } while $seen{$id}++;
  my $day = 1 + int rand 14; my $sec = int rand 86400;
  my $ts = sprintf('2026-11-%02dT%02d:%02d:%02dZ', $day, int($sec / 3600), int($sec / 60) % 60, $sec % 60);
  my @lines;
  for (1..(1 + int rand 3)) {
    my $p = $exp{$cur} ? sprintf('%d.%02d', 3 + int rand 80, (qw(00 49 50 90 95 99))[int rand 6])
          : $cur eq 'JPY' ? 300 + 5 * int rand 1400 : 1000 * (5 + int rand 60) + (qw(0 500 900 450))[int rand 4];
    push @lines, ['X', $p, 1 + int rand 3];
  }
  my $t = total(\@lines, $discs[int rand @discs], $taxr{$mkt});
  my ($inv, $cap) = minors($t, $cur);
  my $psp = $cur eq 'JPY' && rand() < 0.35 ? 'konbini' : rand() < 0.25 ? 'wallet' : rand() < 0.08 ? 'bank_transfer' : 'card';
  my $r = rand; my $status = $r < 0.04 ? 'refunded_partial' : $r < 0.06 ? 'disputed' : 'settled';
  push @rows, [$ts, $id, $mkt, $cur, $psp, $inv, $cap, $status];
}

mkdir "$dir/fixtures/data"; mkdir "$dir/fixtures/billing"; mkdir "$dir/fixtures/billing/testdata";
open my $C, '>', "$dir/fixtures/data/recon_2026-11-01_14.csv" or die $!;
print $C "order_id,created_at,market,currency,psp_method,invoice_minor,captured_minor,diff_minor,status\n";
printf $C "%s,%s,%s,%s,%s,%d,%d,%d,%s\n", $_->[1], $_->[0], @$_[2..6], $_->[5] - $_->[6], $_->[7] for sort { $a->[0] cmp $b->[0] } @rows;
close $C;
open my $J, '>', "$dir/fixtures/billing/testdata/flagged_orders.jsonl" or die $!;
print $J "$_\n" for @json;
close $J;
my %d; for (@rows) { $d{"$_->[3] diff=" . ($_->[5] - $_->[6])}++ } print STDERR "$_: $d{$_}\n" for sort keys %d;
