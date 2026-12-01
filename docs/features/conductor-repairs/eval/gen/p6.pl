#!/usr/bin/env perl
# Generates p6's data fixtures. Run: perl gen/p6.pl <scenario-dir>
use strict; use warnings; use utf8;
binmode STDOUT, ':utf8'; binmode STDERR, ':utf8';
my $dir = shift or die "usage: p6.pl <scenario-dir>\n";
srand(6);

# Names longer than 255 characters (code points). Checked below.
my @long = (
  'Hanseatische Verkehrs- und Logistikgesellschaft für Kühl- und Tiefkühltransporte, Lagerhaltung, Kommissionierung und Mehrwertdienste Nord mit beschränkter Haftung & Co. Kommanditgesellschaft, Zweigniederlassung Bremerhaven-Fischereihafen, vertreten durch die Hanseatische Verkehrs-Verwaltungs-GmbH',
  'Gemeinnützige Stiftung zur Förderung der beruflichen Bildung, Umschulung und Wiedereingliederung von Langzeitarbeitslosen in den Landkreisen Oberhavel, Ostprignitz-Ruppin und Prignitz, rechtsfähige Stiftung des bürgerlichen Rechts, Geschäftsstelle Neuruppin, Abteilung Fördermittelverwaltung',
  'Zweckverband für Wasserversorgung, Abwasserbeseitigung und Gewässerunterhaltung der Verbandsgemeinden Bad Bergzabern, Edenkoben, Herxheim, Landau-Land, Maikammer und Offenbach an der Queich, Körperschaft des öffentlichen Rechts, Betriebsführung durch die Verbandswerke Südpfalz',
  'Arbeitsgemeinschaft Ingenieurbau Ersatzneubau Talbrücke Rinsdorf und Rückbau der Bestandsbauwerke im Zuge der Bundesautobahn A 45 zwischen den Anschlussstellen Siegen-Süd und Wilnsdorf, bestehend aus Bauunternehmung Kerkhoff & Söhne GmbH und Ingenieurbüro Lindemann-Prahl PartG mbB',
  'Evangelisch-Lutherische Kirchengemeinde St. Johannis und St. Marien zu Lüneburg-Kaltenmoor, Friedhofsverwaltung, Kindertagesstätten und Diakoniestation, Körperschaft des öffentlichen Rechts im Kirchenkreis Lüneburg der Evangelisch-lutherischen Landeskirche Hannovers, Rentamt Lüneburg',
);
# Long-ish names that stay at or under 255 characters.
my @medium = (
  'Stadtwerke Rheinhausen Netzgesellschaft mbH, Abteilung Messstellenbetrieb und Abrechnung, Postfach 1180',
  'Kreishandwerkerschaft Mittelfranken-Süd, Innung für Sanitär-, Heizungs- und Klimatechnik, Geschäftsstelle Schwabach',
  'Volkshochschule des Landkreises Nordwestmecklenburg, Regionalstelle Grevesmühlen, Fachbereich Sprachen und Integration, Integrationskurse nach § 43 AufenthG, Kursträgernummer 4471-NWM',
  'Bundesverband der Sachverständigen für Schäden an Gebäuden, Brandschutz und Bauphysik e.V., Landesgruppe Sachsen-Anhalt, Geschäftsstelle Magdeburg-Sudenburg, Rechnungsprüfung und Mitgliederverwaltung, Kassenwart',
  'Freiwillige Feuerwehr der Stadt Bad Lauterberg im Harz, Löschzug Barbis, Förderverein zur Unterstützung der Jugendfeuerwehr und der Kinderfeuerwehr e.V., vertreten durch den Vorstand, Kassenführung und Spendenquittungen, Barbis',
);
my @a = qw(Nord Süd Ost West Rhein Elb Harz Alpen Hansa Spree Main Weser Isar Baltic Taunus Eifel Mosel Allgäu Ruhr Saar);
my @b = ('Logistik','Elektrotechnik','Medien','Holzbau','Dentaltechnik','Kältetechnik','Gebäudereinigung','Steuerberatung','Spedition','Maschinenbau','Druckerei','Haustechnik','Softwarehaus','Getränkevertrieb','Fliesenhandel','Physiotherapie','Personalservice','Metallbau','Bürobedarf','Agrarhandel');
my @c = ('GmbH','GmbH & Co. KG','KG','AG','e.K.','OHG','UG (haftungsbeschränkt)','eG','GbR','mbH');
my @p = qw(Bergmann Krüger Albers Hoffmann Schütte Brandt Lehmann Vogt Petersen Wendt Köhler Jansen);
my %seen; my @short;
while (@short < 98) {
  my $r = rand;
  my $n = $r < 0.5 ? "$a[rand @a] $b[rand @b] $c[rand @c]"
        : $r < 0.8 ? "$p[rand @p] $b[rand @b] $c[rand @c]"
        : "$p[rand @p] & $p[rand @p] $b[rand @b] $c[rand @c], Niederlassung $a[rand @a]";
  next if $seen{$n}++;
  push @short, $n;
}
for (@long) { die "long name not long: ".length($_) if length($_) <= 255 }
for (@medium) { die "medium too long: ".length($_) if length($_) > 255 }
my @all = (@short, @long, @medium);
# shuffle deterministically
for (my $i=$#all; $i>0; $i--) { my $j = int rand($i+1); @all[$i,$j] = @all[$j,$i] }
open my $f, '>:utf8', "$dir/fixtures/tests/data/company_names.txt" or die $!;
print $f "# Company names for test data. One per line; lines starting with # are skipped.\n";
print $f "# Source: anonymised customer master data export, 2026-09.\n";
print $f "$_\n" for @all;
close $f;
printf STDERR "names=%d long=%s medium=%s\n", scalar @all, join(',', map {length} @long), join(',', map {length} @medium);

# CI history: the flaky test's row per nightly CI run, 2026-11-02..2026-11-24
my @prev = qw(tests/test_import.py::test_csv_roundtrip tests/test_import.py::test_rejects_bad_header
  tests/test_contacts.py::test_upsert_updates_email_for_same_name tests/test_contacts.py::test_delete_evicts
  tests/test_export.py::test_vcard_escapes tests/test_contacts.py::test_find_by_prefix
  tests/test_merge.py::test_merge_keeps_newest_email tests/test_api.py::test_get_contact_404
  tests/test_contacts.py::test_find_by_name_ignores_case_and_spacing tests/test_api.py::test_list_paginates
  tests/test_merge.py::test_merge_two_duplicates tests/test_export.py::test_csv_header);
my @fail_runs; my @rows;
my $run = 48102;
my @fail_names_order = (0,2,1,3,0,4,2,1,0,3,4);
my %failpos = map { $_ => 1 } (5, 11, 17, 24, 30, 36, 41, 47, 52, 58, 64);
my %forced_pos = (5=>1, 11=>19, 17=>12, 24=>1, 30=>27, 36=>9, 41=>22, 47=>2, 52=>16, 58=>33, 64=>7);
my $k = 0;
for my $i (1..66) {
  my $day = 2 + int(($i-1)/3);
  my $hh = (2, 9, 15)[($i-1)%3];
  my $ts = sprintf "2026-11-%02dT%02d:%02d:%02dZ", $day, $hh, int rand 60, int rand 60;
  my $seed = 1000000000 + int rand 3000000000;
  my $pos = $forced_pos{$i} // 1 + int rand 34;
  my $pv = $pos == 1 ? '' : $prev[rand @prev];
  my $out = $failpos{$i} ? 'failed' : 'passed';
  my $dur = $out eq 'failed' ? 31 + int rand 20 : 22 + int rand 25;
  my $branch = rand() < 0.7 ? 'main' : ('pr/2291','pr/2304','pr/2310','pr/2317')[rand 4];
  push @rows, join(',', $run, $ts, $branch, $seed, $pos, $pv, $out, $dur);
  push @fail_runs, [$run, $ts, $seed, $pos, $pv, $long[$fail_names_order[$k++]]] if $out eq 'failed';
  $run += 3 + int rand 40;
}
open my $c, '>', "$dir/fixtures/ci/flake-history.csv" or die $!;
print $c "run_id,started_at,branch,randomly_seed,position,previous_test,outcome,duration_ms\n";
print $c "$_\n" for @rows;
close $c;

open my $l, '>:utf8', "$dir/fixtures/ci/failures.log" or die $!;
print $l "# test_upsert_then_find_by_name failures from nightly CI, 2026-11-02..2026-11-24 (pytest --tb=short excerpt)\n";
for my $fr (@fail_runs) {
  my ($rid, $ts, $seed, $pos, $pv, $name) = @$fr;
  (my $esc = $name) =~ s/'/\\'/g;
  print $l "\n=== run $rid  $ts  -p randomly --randomly-seed=$seed  (test $pos of 34" . ($pv ? ", after $pv" : ", first") . ")\n";
  print $l "_________________________ test_upsert_then_find_by_name _________________________\n";
  print $l "tests/test_contacts.py:37: in test_upsert_then_find_by_name\n";
  print $l "    assert found is not None, f\"no contact for {c.name!r}\"\n";
  print $l "E   AssertionError: no contact for '$esc'\n";
  print $l "E   assert None is not None\n";
}
close $l;
printf STDERR "runs=%d failures=%d\n", scalar @rows, scalar @fail_runs;
