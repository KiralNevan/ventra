<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\BriefStatus;
use App\Enums\ChangeRequestRequester;
use App\Enums\PaymentTermStatus;
use App\Enums\ProjectStatus;
use App\Models\CrewMember;
use App\Models\EventProject;
use App\Models\Organization;
use App\Models\User;
use App\Services\BriefService;
use App\Services\CrewService;
use App\Services\MagicLinkService;
use App\Services\RundownShiftService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::query()->updateOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Demo Owner',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
            ],
        );

        $organization = Organization::query()->firstOrCreate(
            ['slug' => 'ventra-demo-eo'],
            [
                'name' => 'Ventra Demo EO',
                'plan_tier' => 'PRO',
            ],
        );

        $organization->memberships()->firstOrCreate(
            ['user_id' => $user->id],
            ['role' => 'owner'],
        );

        $user->forceFill(['current_organization_id' => $organization->id])->save();

        $eventDate = Carbon::now('Asia/Jakarta')->addDays(30)->startOfDay();

        $project = EventProject::query()
            ->withoutGlobalScope('organization')
            ->firstOrCreate(
                [
                    'organization_id' => $organization->id,
                    'title' => 'Pernikahan Demo Andi & Sari',
                ],
                [
                    'created_by' => $user->id,
                    'client_name' => 'Andi & Sari',
                    'client_phone' => '081234567890',
                    'event_date' => $eventDate->toDateString(),
                    'venue' => 'Ballroom Hotel Demo',
                    'contract_value' => 75_000_000,
                    'status' => ProjectStatus::ACTIVE,
                    'timezone' => 'Asia/Jakarta',
                    'description' => 'Proyek demo untuk melihat seluruh fitur Ventra.',
                ],
            );

        $brief = $project->brief()->firstOrCreate(
            ['project_id' => $project->id],
            [
                'content' => "Konsep: rustic elegant, 200 tamu.\n- Dekorasi bunga putih\n- Photobooth di area reception\n- Katering 200 pax",
                'status' => BriefStatus::REVIEW,
                'version' => 1,
                'updated_by' => $user->id,
            ],
        );

        if ($project->paymentTerms()->count() === 0) {
            $project->paymentTerms()->createMany([
                [
                    'label' => 'DP 50%',
                    'amount' => 37_500_000,
                    'due_date' => now()->addDays(7)->toDateString(),
                    'payment_status' => PaymentTermStatus::UNPAID,
                ],
                [
                    'label' => 'Pelunasan',
                    'amount' => 37_500_000,
                    'due_date' => $eventDate->copy()->subDays(7)->toDateString(),
                    'payment_status' => PaymentTermStatus::UNPAID,
                ],
            ]);
        }

        if ($project->rundownItems()->count() === 0) {
            $items = [
                ['Akad Nikah', '09:00', '10:00', ['MC', 'Foto/Video', 'Sound'], true],
                ['Sesi Foto Keluarga', '10:00', '10:45', ['Foto/Video'], false],
                ['Makan Siang', '11:00', '12:00', ['Katering', 'ALL'], false],
                ['Hiburan & Dance', '12:00', '13:00', ['MC', 'Sound'], false],
            ];

            foreach ($items as $index => [$name, $start, $end, $roles, $fixed]) {
                $project->rundownItems()->create([
                    'order_index' => $index + 1,
                    'session_name' => $name,
                    'scheduled_start' => Carbon::parse($eventDate->toDateString().' '.$start, 'Asia/Jakarta'),
                    'scheduled_end' => Carbon::parse($eventDate->toDateString().' '.$end, 'Asia/Jakarta'),
                    'target_roles' => $roles,
                    'fixed_anchor' => $fixed,
                    'item_status' => 'PENDING',
                ]);
            }
        }

        $crew = [
            ['Budi MC', 'MC', 1_500_000],
            ['Citra Fotografer', 'Fotografer', 2_500_000],
            ['Dapur Demo', 'Katering', 8_000_000],
        ];

        foreach ($crew as [$name, $role, $fee]) {
            $member = CrewMember::query()->firstOrCreate(
                [
                    'organization_id' => $organization->id,
                    'full_name' => $name,
                ],
                [
                    'phone' => '08120000000'.rand(1, 9),
                    'skill_role' => $role,
                    'default_fee' => $fee,
                ],
            );

            if (! $project->crewAssignments()->where('crew_member_id', $member->id)->exists()) {
                app(CrewService::class)->assign($project, $member, $fee, 250_000);
            }
        }

        if ($project->expenses()->count() === 0) {
            $project->expenses()->createMany([
                ['category' => 'Dekorasi', 'vendor_name' => 'Vendor Bunga Demo', 'amount' => 12_000_000],
                ['category' => 'Katering', 'vendor_name' => 'Dapur Demo', 'amount' => 20_000_000],
                ['category' => 'Dokumentasi', 'vendor_name' => 'Citra Studio', 'amount' => 5_000_000],
            ]);
        }

        if ($brief->changeRequests()->count() === 0) {
            app(BriefService::class)->createChangeRequest(
                $project,
                ChangeRequestRequester::EO,
                'Tambah photobooth dan 20 kursi tambahan',
                2_500_000,
                $user->id,
            );
        }

        if ($project->broadcasts()->count() === 0) {
            app(RundownShiftService::class)->broadcast(
                $project,
                'Demo: akad dimulai 10 menit lagi.',
                'warning',
                $user->id,
            );
        }

        $links = app(MagicLinkService::class)->issueBoth($project);

        $this->command?->info('Demo login: test@example.com / password');
        $this->command?->info('Client portal: '.route('portal.show', ['token' => $links[MagicLinkService::CLIENT]]));
        $this->command?->info('Live rundown: '.route('rundown.show', ['token' => $links[MagicLinkService::RUNDOWN]]));
    }
}
