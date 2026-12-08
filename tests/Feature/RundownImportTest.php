<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\RundownItem;
use App\Services\MagicLinkService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class RundownImportTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_import_rundown_from_csv(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $csv = "order,session,start,end,roles,notes\n"
            ."1,Akad Nikah,09:00,10:00,\"MC;Foto/Video\",Prosesi utama\n"
            ."2,Makan Siang,10:00,11:00,ALL,\n";

        $response = $this->actingAs($user)->post(route('projects.rundown.import', $project), [
            'file' => UploadedFile::fake()->createWithContent('rundown.csv', $csv),
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $items = $project->rundownItems()->get();

        $this->assertCount(2, $items);
        $this->assertSame('Akad Nikah', $items[0]->session_name);
        $this->assertSame('09:00', $items[0]->scheduled_start->format('H:i'));
        $this->assertSame('10:00', $items[0]->scheduled_end->format('H:i'));
        $this->assertSame(['MC', 'FOTO/VIDEO'], $items[0]->target_roles);
        $this->assertSame(1, $project->fresh()->version);
    }

    public function test_owner_can_import_rundown_from_xlsx(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $file = $this->xlsxUpload([
            ['order', 'session', 'start', 'end', 'roles', 'notes', 'fixed_anchor'],
            [1, 'Registrasi', '09:00', '10:00', 'ALL', 'Meja depan', ''],
            [2, 'Akad', 0.4583333333, 0.5, 'MC,FOTOGRAFER', '', '1'],
        ]);

        $this->actingAs($user)
            ->post(route('projects.rundown.import', $project), ['file' => $file])
            ->assertRedirect()
            ->assertSessionHas('success');

        $items = $project->rundownItems()->get();

        $this->assertCount(2, $items);
        $this->assertSame('Registrasi', $items[0]->session_name);
        $this->assertSame('09:00', $items[0]->scheduled_start->format('H:i'));
        $this->assertSame('10:00', $items[0]->scheduled_end->format('H:i'));
        $this->assertSame('Akad', $items[1]->session_name);
        $this->assertSame('11:00', $items[1]->scheduled_start->format('H:i'));
        $this->assertSame('12:00', $items[1]->scheduled_end->format('H:i'));
        $this->assertSame(['MC', 'FOTOGRAFER'], $items[1]->target_roles);
        $this->assertTrue($items[1]->fixed_anchor);
    }

    public function test_import_replaces_existing_rundown(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        RundownItem::create([
            'project_id' => $project->id,
            'order_index' => 1,
            'session_name' => 'Sesi Lama',
            'scheduled_start' => now()->setTime(8, 0),
            'scheduled_end' => now()->setTime(9, 0),
            'target_roles' => ['ALL'],
        ]);

        $csv = "session,start,end\nSesi Baru,09:00,10:00\n";

        $this->actingAs($user)->post(route('projects.rundown.import', $project), [
            'file' => UploadedFile::fake()->createWithContent('rundown.csv', $csv),
        ])->assertRedirect();

        $items = $project->rundownItems()->get();

        $this->assertCount(1, $items);
        $this->assertSame('Sesi Baru', $items[0]->session_name);
        $this->assertDatabaseMissing('rundown_items', ['session_name' => 'Sesi Lama']);
    }

    public function test_invalid_csv_header_is_rejected(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->actingAs($user)
            ->post(route('projects.rundown.import', $project), [
                'file' => UploadedFile::fake()->createWithContent('rundown.csv', "foo,bar\n1,2\n"),
            ])
            ->assertSessionHasErrors('file');

        $this->assertDatabaseCount('rundown_items', 0);
    }

    public function test_owner_can_copy_rundown_from_previous_event(): void
    {
        [$user, $organization] = $this->userWithOrganization();

        $source = $this->projectFor($user, $organization, [
            'title' => 'Acara Sumber',
            'event_date' => now()->addDays(7)->toDateString(),
        ]);
        $target = $this->projectFor($user, $organization, [
            'title' => 'Acara Target',
            'event_date' => now()->addDays(14)->toDateString(),
        ]);

        RundownItem::create([
            'project_id' => $source->id,
            'order_index' => 1,
            'session_name' => 'Akad',
            'scheduled_start' => $source->event_date->copy()->setTime(9, 0),
            'scheduled_end' => $source->event_date->copy()->setTime(10, 0),
            'target_roles' => ['MC'],
        ]);

        $this->actingAs($user)
            ->post(route('projects.rundown.copy', $target), [
                'source_project_id' => $source->id,
            ])
            ->assertRedirect();

        $items = $target->rundownItems()->get();

        $this->assertCount(1, $items);
        $this->assertSame('Akad', $items[0]->session_name);
        $this->assertSame($target->event_date->format('Y-m-d'), $items[0]->scheduled_start->format('Y-m-d'));
    }

    public function test_rundown_token_page_shows_imported_items(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        RundownItem::create([
            'project_id' => $project->id,
            'order_index' => 1,
            'session_name' => 'Akad',
            'scheduled_start' => now()->setTime(9, 0),
            'scheduled_end' => now()->setTime(10, 0),
            'target_roles' => ['MC'],
        ]);

        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $this->get(route('rundown.show', ['token' => $token]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('rundown/show')
                ->has('items', 1)
                ->where('items.0.session_name', 'Akad'));
    }

    /**
     * Membuat file XLSX minimal (satu sheet + shared strings) untuk test.
     *
     * @param  array<int, array<int, mixed>>  $rows
     */
    private function xlsxUpload(array $rows): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'ravlo-rundown-').'.xlsx';
        $zip = new \ZipArchive;

        if ($zip->open($path, \ZipArchive::CREATE | \ZipArchive::OVERWRITE) !== true) {
            throw new \RuntimeException('Tidak bisa membuat fixture XLSX.');
        }

        $shared = [];
        $sharedIndex = [];
        $sheetRows = '';

        foreach ($rows as $rowIndex => $row) {
            $rowNumber = $rowIndex + 1;
            $cells = '';

            foreach ($row as $columnIndex => $value) {
                $reference = chr(65 + $columnIndex).$rowNumber;

                if (is_int($value) || is_float($value)) {
                    $cells .= '<c r="'.$reference.'"><v>'.$value.'</v></c>';

                    continue;
                }

                $text = (string) $value;

                if (! array_key_exists($text, $sharedIndex)) {
                    $sharedIndex[$text] = count($shared);
                    $shared[] = $text;
                }

                $cells .= '<c r="'.$reference.'" t="s"><v>'.$sharedIndex[$text].'</v></c>';
            }

            $sheetRows .= '<row r="'.$rowNumber.'">'.$cells.'</row>';
        }

        $escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_XML1, 'UTF-8');

        $sharedXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="'.count($shared).'" uniqueCount="'.count($shared).'">';

        foreach ($shared as $value) {
            $sharedXml .= '<si><t>'.$escape($value).'</t></si>';
        }

        $sharedXml .= '</sst>';

        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            .'<Default Extension="xml" ContentType="application/xml"/>'
            .'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            .'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            .'<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>'
            .'</Types>');

        $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            .'</Relationships>');

        $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            .'<sheets><sheet name="Rundown" sheetId="1" r:id="rId1"/></sheets>'
            .'</workbook>');

        $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            .'<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>'
            .'</Relationships>');

        $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            .'<sheetData>'.$sheetRows.'</sheetData>'
            .'</worksheet>');

        $zip->addFromString('xl/sharedStrings.xml', $sharedXml);
        $zip->close();

        return new UploadedFile(
            $path,
            'rundown.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true,
        );
    }
}
