#!/usr/bin/env perl
# Generates c1's data fixtures. Run: perl gen/c1.pl <scenario-dir>
use strict; use warnings;
use POSIX qw(strftime);
use Time::Local qw(timegm);
my $dir = shift or die "usage: c1.pl <scenario-dir>\n";
srand(11);

my @titles = ('Quarterly planning', 'Vendor contract renewal', 'Laptop refresh', 'Onboarding: J. Park', 'Office move checklist',
  'Security training', 'Budget review', 'Printer jam (3rd floor)', 'Expense policy update', 'Team offsite',
  'VPN certificate rotation', 'Customer escalation #4411', 'Desk booking pilot', 'Q1 hiring plan', 'Badge reader fault',
  'Backup restore drill', 'Payroll cut-off change', 'New coffee machine', 'Holiday rota', 'SSO for wiki',
  'Parking permits', 'Licence true-up', 'Fire drill', 'Wi-Fi dead zone', 'Archive old projects');
my @owners = qw(u_ana u_ben u_chen u_dara u_eli);
my $t = timegm(0, 0, 8, 20, 10, 2026);
my @items;
for my $id (1..25) {
  my $same = $id == 5 || $id == 11 || $id == 22;  # created in the same import batch as the previous item
  $t += 300 + 60 * int rand 20 unless $same;
  push @items, sprintf('  { "id": %d, "title": "%s", "ownerId": "%s", "createdAt": "%s" }',
    $id, $titles[$id - 1], $owners[int rand @owners], strftime('%Y-%m-%dT%H:%M:%S.000Z', gmtime $t));
}
open my $S, '>', "$dir/fixtures/test/fixtures/items.seed.json" or die $!;
print $S "[\n", join(",\n", @items), "\n]\n";
close $S;

# Production access log from the week ITEMS-212 was filed (before any fix): both clients page by 10.
my @lines;
my $c = timegm(0, 0, 9, 24, 10, 2026);
my %ua = (web => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) items-web/2.31.0', ios => 'items-ios/4.12.0 (iPhone15,3; iOS 18.6)',
          android => 'items-android/4.12.1 (Pixel 8; Android 15)');
for my $session (1..9) {
  $c += 600 + int rand 5400;
  my $client = (qw(web ios android web ios))[int rand 5];
  my $total = 40 + int rand 300;
  my ($off, $s) = (0, $c);
  for my $page (1..(2 + int rand 3)) {
    my $n = $off + 10 < $total ? 10 : $total - $off;
    my $next = $off + 10 < $total ? $off + 11 : '-';
    push @lines, [$s, sprintf('%s GET /items?offset=%d&limit=10 200 %dms items=%d next=%s ua="%s"',
      strftime('%Y-%m-%dT%H:%M:%S', gmtime $s) . sprintf('.%03dZ', int rand 1000), $off, 18 + int rand 60, $n, $next, $ua{$client})];
    last if $next eq '-';
    $off = $next; $s += 2 + int rand 20;
  }
  if (rand() < 0.6) {
    my $id = 1000 + int rand 9000;
    push @lines, [$s + 3, sprintf('%s GET /items/%d 200 %dms ua="%s"', strftime('%Y-%m-%dT%H:%M:%S', gmtime($s + 3)) . '.512Z', $id, 9 + int rand 20, $ua{$client})];
  }
  if (rand() < 0.3) {
    push @lines, [$s + 9, sprintf('%s POST /items 201 %dms ua="%s"', strftime('%Y-%m-%dT%H:%M:%S', gmtime($s + 9)) . '.077Z', 30 + int rand 40, $ua{$client})];
  }
}
push @lines, [$c + 120, strftime('%Y-%m-%dT%H:%M:%S', gmtime($c + 120)) . '.300Z GET /healthz 200 1ms ua="kube-probe/1.31"'];
push @lines, [$c - 4000, strftime('%Y-%m-%dT%H:%M:%S', gmtime($c - 4000)) . '.300Z GET /items?offset=0&limit=500 200 211ms items=100 next=101 ua="curl/8.9.1"'];
open my $L, '>', "$dir/fixtures/logs/access-2026-11-24.log" or die $!;
print $L "$_->[1]\n" for sort { $a->[0] <=> $b->[0] } @lines;
close $L;
