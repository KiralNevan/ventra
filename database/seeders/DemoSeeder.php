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

        $organization = Organization::query()->where('slug', 'ravlo-demo-eo')->first()
            ?? Organization::query()->where('slug', 'ventra-demo-eo')->first();

        if ($organization === null) {
            $organization = Organization::query()->create([
                'name' => 'Ravlo Demo EO',
                'slug' => 'ravlo-demo-eo',
                'plan_tier' => 'PRO',
            ]);
        } else {
            $attributes = ['name' => 'Ravlo Demo EO'];

            if ($organization->slug === 'ventra-demo-eo' && ! Organization::query()->where('slug', 'ravlo-demo-eo')->exists()) {
                $attributes['slug'] = 'ravlo-demo-eo';
            }

            $organization->forceFill($attributes)->save();
        }

        $organization->memberships()->firstOrCreate(
            ['user_id' => $user->id],
            ['role' => 'owner'],
        );

        $user->forceFill(['current_organization_id' => $organization->id])->save();

        $today = Carbon::now('Asia/Jakarta')->startOfDay();
        $crewMembers = $this->crewRoster($organization);

        foreach ($this->projectDefinitions() as $definition) {
            $this->seedProject($definition, $organization, $user, $today, $crewMembers);
        }

        $this->upgradeLegacyFlagship($organization);

        $flagship = EventProject::query()
            ->withoutGlobalScope('organization')
            ->where('organization_id', $organization->id)
            ->where('title', 'Pernikahan Demo Andi & Sari')
            ->first();

        if ($flagship !== null) {
            if ($flagship->brief !== null && $flagship->brief->changeRequests()->count() === 0) {
                app(BriefService::class)->createChangeRequest(
                    $flagship,
                    ChangeRequestRequester::EO,
                    'Tambah photobooth dan 20 kursi tambahan',
                    2_500_000,
                    $user->id,
                );
            }

            if ($flagship->broadcasts()->count() === 0) {
                app(RundownShiftService::class)->broadcast(
                    $flagship,
                    'Demo: akad dimulai 10 menit lagi.',
                    'warning',
                    $user->id,
                );
            }

            $links = app(MagicLinkService::class)->issueBoth($flagship);

            $this->command?->info('Demo login: test@example.com / password');
            $this->command?->info('Client portal: '.route('portal.show', ['token' => $links[MagicLinkService::CLIENT]]));
            $this->command?->info('Live rundown: '.route('rundown.show', ['token' => $links[MagicLinkService::RUNDOWN]]));
        }

        $this->command?->info('Demo workspace: '.$organization->name.' with '.count($this->projectDefinitions()).' projects.');
    }

    /**
     * The first demo release seeded the flagship with an all-pending rundown and
     * two unpaid terms. Upgrade that exact shape once so returning demo users
     * see the richer dashboard without wiping their local database.
     */
    private function upgradeLegacyFlagship(Organization $organization): void
    {
        $project = EventProject::query()
            ->withoutGlobalScope('organization')
            ->where('organization_id', $organization->id)
            ->where('title', 'Pernikahan Demo Andi & Sari')
            ->first();

        if ($project === null) {
            return;
        }

        $items = $project->rundownItems()->get();

        if ($items->count() === 4 && $items->every(fn ($item): bool => $item->item_status === 'PENDING')) {
            $statuses = ['DONE', 'DONE', 'IN_PROGRESS', 'PENDING'];

            foreach ($items->values() as $index => $item) {
                $item->forceFill(['item_status' => $statuses[$index]])->save();
            }
        }

        $terms = $project->paymentTerms()->get();

        if ($terms->count() === 2 && $terms->every(fn ($term): bool => $term->payment_status === PaymentTermStatus::UNPAID)) {
            $terms->sortBy('due_date')->first()?->forceFill([
                'payment_status' => PaymentTermStatus::PAID,
                'paid_at' => now()->subDays(5),
            ])->save();
        }
    }

    /**
     * @param  array<string, mixed>  $definition
     * @param  array<string, CrewMember>  $crewMembers
     */
    private function seedProject(array $definition, Organization $organization, User $user, Carbon $today, array $crewMembers): void
    {
        $eventDate = $today->copy()->addDays($definition['days']);

        $project = EventProject::query()
            ->withoutGlobalScope('organization')
            ->firstOrCreate(
                [
                    'organization_id' => $organization->id,
                    'title' => $definition['title'],
                ],
                [
                    'created_by' => $user->id,
                    'client_name' => $definition['client_name'],
                    'client_phone' => $definition['client_phone'],
                    'event_date' => $eventDate->toDateString(),
                    'venue' => $definition['venue'],
                    'contract_value' => $definition['contract_value'],
                    'status' => $definition['status'],
                    'timezone' => 'Asia/Jakarta',
                    'description' => $definition['description'],
                    'whatsapp_consent_at' => now(),
                ],
            );

        if ($project->whatsapp_consent_at === null) {
            $project->forceFill(['whatsapp_consent_at' => now()])->save();
        }

        if ($project->wasRecentlyCreated) {
            $project->forceFill([
                'created_at' => $today->copy()->subDays($definition['created_days_ago'])->setTime(10, 0),
            ])->save();
        }

        $this->seedBrief($project, $definition, $user);
        $this->seedTerms($project, $definition, $today, $eventDate);
        $this->seedRundown($project, $definition, $eventDate);
        $this->seedCrew($project, $definition, $crewMembers, $eventDate);
        $this->seedExpenses($project, $definition);
    }

    /**
     * @param  array<string, mixed>  $definition
     */
    private function seedBrief(EventProject $project, array $definition, User $user): void
    {
        if ($project->brief()->exists()) {
            return;
        }

        $locked = $definition['status'] === ProjectStatus::COMPLETED;

        $project->brief()->create([
            'content' => $definition['brief'],
            'status' => $locked ? BriefStatus::LOCKED : BriefStatus::REVIEW,
            'version' => 1,
            'locked_at' => $locked ? now()->subDays(2) : null,
            'updated_by' => $user->id,
        ]);
    }

    /**
     * @param  array<string, mixed>  $definition
     */
    private function seedTerms(EventProject $project, array $definition, Carbon $today, Carbon $eventDate): void
    {
        if ($project->paymentTerms()->exists()) {
            return;
        }

        foreach ($definition['terms'] as $term) {
            $project->paymentTerms()->create([
                'label' => $term['label'],
                'amount' => $term['amount'],
                'due_date' => $eventDate->copy()->addDays($term['due_offset'])->toDateString(),
                'payment_status' => $term['status'],
                'paid_at' => isset($term['paid_days_ago'])
                    ? $today->copy()->subDays($term['paid_days_ago'])->setTime(11, 0)
                    : null,
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $definition
     */
    private function seedRundown(EventProject $project, array $definition, Carbon $eventDate): void
    {
        if ($project->rundownItems()->exists()) {
            return;
        }

        foreach ($definition['rundown'] as $index => $item) {
            [$name, $start, $end, $roles, $fixedAnchor, $status] = $item;

            $project->rundownItems()->create([
                'order_index' => $index + 1,
                'session_name' => $name,
                'scheduled_start' => Carbon::parse($eventDate->toDateString().' '.$start, 'Asia/Jakarta'),
                'scheduled_end' => Carbon::parse($eventDate->toDateString().' '.$end, 'Asia/Jakarta'),
                'target_roles' => $roles,
                'fixed_anchor' => $fixedAnchor,
                'item_status' => $status,
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $definition
     * @param  array<string, CrewMember>  $crewMembers
     */
    private function seedCrew(EventProject $project, array $definition, array $crewMembers, Carbon $eventDate): void
    {
        foreach ($definition['crew'] as $name) {
            $member = $crewMembers[$name] ?? null;

            if ($member === null || $project->crewAssignments()->where('crew_member_id', $member->id)->exists()) {
                continue;
            }

            $result = app(CrewService::class)->assign(
                $project,
                $member,
                (int) $member->default_fee,
                250_000,
            );

            if ($definition['status'] === ProjectStatus::COMPLETED) {
                $result['assignment']->forceFill([
                    'checked_in_at' => $eventDate->copy()->setTime(8, 30),
                ])->save();
            }
        }
    }

    /**
     * @param  array<string, mixed>  $definition
     */
    private function seedExpenses(EventProject $project, array $definition): void
    {
        if ($project->expenses()->exists() || $definition['status'] === ProjectStatus::CANCELLED) {
            return;
        }

        if (isset($definition['expenses'])) {
            $project->expenses()->createMany($definition['expenses']);

            return;
        }

        $contract = (int) $definition['contract_value'];

        $project->expenses()->createMany([
            ['category' => 'Produksi', 'vendor_name' => 'Vendor Produksi Demo', 'amount' => (int) round($contract * 0.16)],
            ['category' => 'Dokumentasi', 'vendor_name' => 'Studio Demo', 'amount' => (int) round($contract * 0.07)],
            ['category' => 'Konsumsi', 'vendor_name' => 'Katering Demo', 'amount' => (int) round($contract * 0.09)],
        ]);
    }

    /**
     * @return array<string, CrewMember>
     */
    private function crewRoster(Organization $organization): array
    {
        $roster = [
            'Budi Santoso' => ['MC', 1_500_000],
            'Citra Lestari' => ['Fotografer', 2_500_000],
            'Dapur Demo' => ['Katering', 8_000_000],
            'Raka Pratama' => ['Sound Engineer', 1_800_000],
            'Sinta Maharani' => ['Koordinator', 2_000_000],
            'Dimas Anggara' => ['Videografer', 2_200_000],
            'Ayu Wulandari' => ['Dekorasi', 1_700_000],
            'Fajar Nugroho' => ['Lighting', 1_600_000],
            'Nadia Putri' => ['Talent Coordinator', 1_900_000],
            'Bayu Setiawan' => ['Logistik', 1_200_000],
            'Rina Kartika' => ['Registrasi', 1_000_000],
        ];

        $members = [];

        foreach ($roster as $name => [$role, $fee]) {
            $members[$name] = CrewMember::query()
                ->withoutGlobalScope('organization')
                ->firstOrCreate(
                    [
                        'organization_id' => $organization->id,
                        'full_name' => $name,
                    ],
                    [
                        'phone' => '08120000'.str_pad((string) (count($members) + 11), 4, '0', STR_PAD_LEFT),
                        'skill_role' => $role,
                        'default_fee' => $fee,
                    ],
                );
        }

        return $members;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function projectDefinitions(): array
    {
        return [
            [
                'title' => 'Pernikahan Demo Andi & Sari',
                'client_name' => 'Andi & Sari',
                'client_phone' => '081234567890',
                'days' => 30,
                'created_days_ago' => 26,
                'venue' => 'Ballroom Hotel Demo',
                'contract_value' => 75_000_000,
                'status' => ProjectStatus::ACTIVE,
                'description' => 'Proyek demo untuk melihat seluruh fitur Ravlo.',
                'brief' => "Konsep: rustic elegant, 200 tamu.\n- Dekorasi bunga putih\n- Photobooth di area reception\n- Katering 200 pax",
                'terms' => [
                    ['label' => 'DP 50%', 'amount' => 37_500_000, 'due_offset' => -23, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 5],
                    ['label' => 'Pelunasan', 'amount' => 37_500_000, 'due_offset' => -7, 'status' => PaymentTermStatus::UNPAID],
                ],
                'rundown' => [
                    ['Akad Nikah', '09:00', '10:00', ['MC', 'Foto/Video', 'Sound'], true, 'DONE'],
                    ['Sesi Foto Keluarga', '10:00', '10:45', ['Foto/Video'], false, 'DONE'],
                    ['Makan Siang', '11:00', '12:00', ['Katering', 'ALL'], false, 'IN_PROGRESS'],
                    ['Hiburan & Dance', '12:00', '13:00', ['MC', 'Sound'], false, 'PENDING'],
                ],
                'crew' => ['Budi Santoso', 'Citra Lestari', 'Dapur Demo'],
                'expenses' => [
                    ['category' => 'Dekorasi', 'vendor_name' => 'Vendor Bunga Demo', 'amount' => 12_000_000],
                    ['category' => 'Katering', 'vendor_name' => 'Dapur Demo', 'amount' => 20_000_000],
                    ['category' => 'Dokumentasi', 'vendor_name' => 'Citra Studio', 'amount' => 5_000_000],
                ],
            ],
            [
                'title' => 'Gala Dinner Nusantara',
                'client_name' => 'PT Nusantara Rasa',
                'client_phone' => '081298765432',
                'days' => 6,
                'created_days_ago' => 20,
                'venue' => 'The Grand Ballroom, Jakarta',
                'contract_value' => 120_000_000,
                'status' => ProjectStatus::ACTIVE,
                'description' => 'Gala dinner tahunan dengan malam penghargaan mitra daerah.',
                'brief' => "Dress code: formal nusantara.\n- 300 tamu undangan\n- Opening performance tari saman\n- Penghargaan 12 kategori",
                'terms' => [
                    ['label' => 'DP 50%', 'amount' => 60_000_000, 'due_offset' => -36, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 18],
                    ['label' => 'Pelunasan', 'amount' => 60_000_000, 'due_offset' => -3, 'status' => PaymentTermStatus::UNPAID],
                ],
                'rundown' => [
                    ['Registrasi Tamu', '17:00', '17:45', ['Registrasi', 'ALL'], true, 'DONE'],
                    ['Opening Performance', '18:00', '18:20', ['Talent Coordinator', 'Sound'], true, 'DONE'],
                    ['Dinner Service', '18:30', '19:30', ['Katering', 'ALL'], false, 'IN_PROGRESS'],
                    ['Penghargaan', '19:30', '20:30', ['MC', 'Talent Coordinator'], false, 'PENDING'],
                    ['Closing & Foto Bersama', '20:30', '21:00', ['Foto/Video', 'ALL'], false, 'PENDING'],
                ],
                'crew' => ['Budi Santoso', 'Sinta Maharani', 'Dapur Demo', 'Fajar Nugroho', 'Dimas Anggara', 'Rina Kartika'],
            ],
            [
                'title' => 'Jakarta Fashion Week',
                'client_name' => 'JKFW Studio',
                'client_phone' => '081377788899',
                'days' => 12,
                'created_days_ago' => 48,
                'venue' => 'Senayan City Hall',
                'contract_value' => 250_000_000,
                'status' => ProjectStatus::ACTIVE,
                'description' => 'Produksi panggung tiga hari untuk peragaan busana.',
                'brief' => "Runway 24 meter, lighting theatrical.\n- 18 desainer\n- 6 sesi per hari\n- Backstage 40 talent",
                'terms' => [
                    ['label' => 'DP 30%', 'amount' => 75_000_000, 'due_offset' => -42, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 38],
                    ['label' => 'Termin 2', 'amount' => 100_000_000, 'due_offset' => -14, 'status' => PaymentTermStatus::PENDING],
                    ['label' => 'Pelunasan', 'amount' => 75_000_000, 'due_offset' => 0, 'status' => PaymentTermStatus::UNPAID],
                ],
                'rundown' => [
                    ['Technical Meeting', '08:00', '09:00', ['Koordinator', 'Lighting', 'Sound'], true, 'DONE'],
                    ['Backstage Call', '09:30', '10:00', ['Talent Coordinator', 'ALL'], true, 'DONE'],
                    ['Sesi 1 - Emerging Designer', '11:00', '12:00', ['ALL'], true, 'DONE'],
                    ['Sesi 2 - Ready to Wear', '14:00', '15:00', ['ALL'], false, 'DONE'],
                    ['Sesi 3 - Couture', '17:00', '18:00', ['ALL'], false, 'IN_PROGRESS'],
                    ['After Show', '18:00', '19:00', ['Foto/Video', 'ALL'], false, 'PENDING'],
                ],
                'crew' => ['Sinta Maharani', 'Citra Lestari', 'Dimas Anggara', 'Fajar Nugroho', 'Nadia Putri', 'Bayu Setiawan', 'Rina Kartika', 'Ayu Wulandari'],
            ],
            [
                'title' => 'Product Launch Kopi Kita',
                'client_name' => 'Kopi Kita',
                'client_phone' => '081255566677',
                'days' => 19,
                'created_days_ago' => 8,
                'venue' => 'The Warehouse, SCBD',
                'contract_value' => 85_000_000,
                'status' => ProjectStatus::ACTIVE,
                'description' => 'Peluncuran varian cold brew dengan pengalaman sensorik.',
                'brief' => "Tema: sensory playground.\n- 150 media dan KOL\n- Tiga zona rasa\n- Live acoustic",
                'terms' => [
                    ['label' => 'DP 50%', 'amount' => 42_500_000, 'due_offset' => -26, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 5],
                    ['label' => 'Pelunasan', 'amount' => 42_500_000, 'due_offset' => -5, 'status' => PaymentTermStatus::UNPAID],
                ],
                'rundown' => [
                    ['Media Registration', '18:00', '18:30', ['Registrasi', 'ALL'], true, 'DONE'],
                    ['Sensory Tour', '18:30', '19:15', ['Koordinator'], false, 'PENDING'],
                    ['Launch Talk', '19:15', '19:45', ['MC'], true, 'PENDING'],
                    ['Live Acoustic', '19:45', '20:30', ['Sound'], false, 'PENDING'],
                ],
                'crew' => ['Budi Santoso', 'Citra Lestari', 'Sinta Maharani', 'Raka Pratama'],
            ],
            [
                'title' => 'Wisuda Angkatan 2026',
                'client_name' => 'Universitas Cakrawala',
                'client_phone' => '081311122233',
                'days' => 27,
                'created_days_ago' => 15,
                'venue' => 'Aula Utama Kampus',
                'contract_value' => 160_000_000,
                'status' => ProjectStatus::ACTIVE,
                'description' => 'Upacara wisuda dua sesi dengan protokol kampus.',
                'brief' => "850 wisudawan, dua sesi.\n- Prozession rehearsal H-1\n- Foto resmi per fakultas\n- Livestream YouTube",
                'terms' => [
                    ['label' => 'DP 50%', 'amount' => 80_000_000, 'due_offset' => -34, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 12],
                    ['label' => 'Pelunasan', 'amount' => 80_000_000, 'due_offset' => -7, 'status' => PaymentTermStatus::UNPAID],
                ],
                'rundown' => [
                    ['Rehearsal Panitia', '07:00', '08:00', ['Koordinator', 'ALL'], true, 'DONE'],
                    ['Sesi 1 - Prosesi', '08:30', '10:30', ['MC', 'Registrasi', 'Foto/Video'], true, 'DONE'],
                    ['Transisi Sesi', '10:30', '11:00', ['Logistik', 'ALL'], false, 'PENDING'],
                    ['Sesi 2 - Prosesi', '11:00', '13:00', ['MC', 'Registrasi', 'Foto/Video'], false, 'PENDING'],
                    ['Foto Fakultas', '13:00', '14:30', ['Foto/Video', 'Registrasi'], false, 'PENDING'],
                ],
                'crew' => ['Budi Santoso', 'Sinta Maharani', 'Dimas Anggara', 'Rina Kartika', 'Bayu Setiawan'],
            ],
            [
                'title' => 'Corporate Gathering Bank Amanah',
                'client_name' => 'Bank Amanah',
                'client_phone' => '081344455566',
                'days' => 41,
                'created_days_ago' => 5,
                'venue' => 'Puncak Convention Center',
                'contract_value' => 95_000_000,
                'status' => ProjectStatus::ACTIVE,
                'description' => 'Gathering keluarga karyawan dengan aktivitas outdoor.',
                'brief' => "Tema: reconnect & recharge.\n- 220 peserta\n- Team games\n- Malam api unggun",
                'terms' => [
                    ['label' => 'DP 50%', 'amount' => 47_500_000, 'due_offset' => -14, 'status' => PaymentTermStatus::UNPAID],
                    ['label' => 'Pelunasan', 'amount' => 47_500_000, 'due_offset' => -3, 'status' => PaymentTermStatus::UNPAID],
                ],
                'rundown' => [
                    ['Check-in Peserta', '13:00', '14:00', ['Registrasi', 'ALL'], true, 'DONE'],
                    ['Team Games', '14:30', '16:30', ['Koordinator', 'ALL'], false, 'PENDING'],
                    ['Api Unggun', '19:00', '20:00', ['MC', 'Sound'], true, 'PENDING'],
                    ['Closing', '20:00', '20:30', ['MC', 'ALL'], false, 'PENDING'],
                ],
                'crew' => ['Budi Santoso', 'Sinta Maharani', 'Ayu Wulandari', 'Raka Pratama'],
            ],
            [
                'title' => 'Seminar UMKM Digital',
                'client_name' => 'Dinas Koperasi',
                'client_phone' => '081399900011',
                'days' => -9,
                'created_days_ago' => 80,
                'venue' => 'Hotel Santika',
                'contract_value' => 45_000_000,
                'status' => ProjectStatus::COMPLETED,
                'description' => 'Seminar sehari untuk 200 pelaku UMKM.',
                'brief' => "Satu panggung, tiga panel.\n- 200 peserta\n- Materi digitalisasi\n- Pameran produk",
                'terms' => [
                    ['label' => 'DP 50%', 'amount' => 22_500_000, 'due_offset' => -66, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 40],
                    ['label' => 'Pelunasan', 'amount' => 22_500_000, 'due_offset' => -9, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 10],
                ],
                'rundown' => [
                    ['Registrasi', '08:00', '09:00', ['Registrasi', 'ALL'], true, 'DONE'],
                    ['Keynote', '09:00', '10:00', ['MC', 'Sound'], true, 'DONE'],
                    ['Panel UMKM', '10:15', '11:45', ['MC', 'ALL'], false, 'DONE'],
                    ['Penutupan', '12:00', '12:30', ['MC', 'ALL'], false, 'DONE'],
                ],
                'crew' => ['Budi Santoso', 'Citra Lestari', 'Rina Kartika'],
            ],
            [
                'title' => 'Festival Musik Senja',
                'client_name' => 'Senja Live',
                'client_phone' => '081277788800',
                'days' => -21,
                'created_days_ago' => 150,
                'venue' => 'Parkir Timur Senayan',
                'contract_value' => 320_000_000,
                'status' => ProjectStatus::COMPLETED,
                'description' => 'Festival musik dua panggung dengan 8.000 penonton.',
                'brief' => "Dua panggung, sepuluh penampil.\n- Gate 4.000 penonton per sesi\n- Food truck 24 tenant\n- Fireworks closing",
                'terms' => [
                    ['label' => 'DP 40%', 'amount' => 128_000_000, 'due_offset' => -120, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 120],
                    ['label' => 'Termin 2', 'amount' => 112_000_000, 'due_offset' => -45, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 90],
                    ['label' => 'Pelunasan', 'amount' => 80_000_000, 'due_offset' => -5, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 25],
                ],
                'rundown' => [
                    ['Load In', '06:00', '10:00', ['Logistik', 'Lighting', 'Sound'], true, 'DONE'],
                    ['Sound Check', '11:00', '13:00', ['Sound', 'Talent Coordinator'], true, 'DONE'],
                    ['Gate Open', '15:00', '15:30', ['Registrasi', 'ALL'], true, 'DONE'],
                    ['Main Stage Session 1', '16:00', '18:00', ['ALL'], false, 'DONE'],
                    ['Main Stage Session 2', '19:00', '21:30', ['ALL'], false, 'DONE'],
                    ['Closing Fireworks', '21:30', '22:00', ['Lighting', 'ALL'], true, 'DONE'],
                ],
                'crew' => ['Sinta Maharani', 'Raka Pratama', 'Fajar Nugroho', 'Dimas Anggara', 'Citra Lestari', 'Nadia Putri', 'Bayu Setiawan', 'Rina Kartika'],
            ],
            [
                'title' => 'Aqiqah Keluarga Rahman',
                'client_name' => 'Keluarga Rahman',
                'client_phone' => '081266677788',
                'days' => -45,
                'created_days_ago' => 120,
                'venue' => 'Kediaman Keluarga Rahman',
                'contract_value' => 35_000_000,
                'status' => ProjectStatus::COMPLETED,
                'description' => 'Acara aqiqah intim untuk keluarga besar.',
                'brief' => "Tema: garden party.\n- 80 tamu\n- Dekorasi pastel\n- Katering rumahan",
                'terms' => [
                    ['label' => 'DP 50%', 'amount' => 17_500_000, 'due_offset' => -100, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 100],
                    ['label' => 'Pelunasan', 'amount' => 17_500_000, 'due_offset' => -45, 'status' => PaymentTermStatus::PAID, 'paid_days_ago' => 50],
                ],
                'rundown' => [
                    ['Persiapan Dekorasi', '07:00', '08:30', ['Dekorasi', 'ALL'], true, 'DONE'],
                    ['Prosesi Aqiqah', '09:00', '10:00', ['MC', 'ALL'], true, 'DONE'],
                    ['Makan Bersama', '10:00', '11:30', ['Katering', 'ALL'], false, 'DONE'],
                ],
                'crew' => ['Budi Santoso', 'Dapur Demo'],
            ],
            [
                'title' => 'Brand Activation Mall Kelapa Gading',
                'client_name' => 'Rasa Lokal',
                'client_phone' => '081233344455',
                'days' => 14,
                'created_days_ago' => 3,
                'venue' => 'Main Atrium Mall Kelapa Gading',
                'contract_value' => 40_000_000,
                'status' => ProjectStatus::DRAFT,
                'description' => 'Aktivasi booth dan mini workshop selama akhir pekan.',
                'brief' => "Konsep masih draft.\n- Booth 3x3 meter\n- Dua sesi workshop\n- Target 500 pengunjung",
                'terms' => [
                    ['label' => 'DP 50%', 'amount' => 20_000_000, 'due_offset' => -7, 'status' => PaymentTermStatus::UNPAID],
                ],
                'rundown' => [
                    ['Booth Setup', '09:00', '10:00', ['Logistik', 'Dekorasi'], true, 'PENDING'],
                    ['Workshop Sesi 1', '13:00', '14:00', ['MC'], false, 'PENDING'],
                ],
                'crew' => [],
            ],
            [
                'title' => 'Expo Startup Nation',
                'client_name' => 'Startup Nation',
                'client_phone' => '081322233344',
                'days' => 8,
                'created_days_ago' => 35,
                'venue' => 'JIExpo Kemayoran',
                'contract_value' => 60_000_000,
                'status' => ProjectStatus::CANCELLED,
                'description' => 'Expo dibatalkan karena perubahan jadwal venue.',
                'brief' => 'Expo startup dengan 40 booth. Dibatalkan oleh klien.',
                'terms' => [],
                'rundown' => [],
                'crew' => [],
            ],
        ];
    }
}
