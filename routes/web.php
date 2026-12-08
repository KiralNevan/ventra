<?php

declare(strict_types=1);

use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\Auth\GoogleAuthController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\BriefController;
use App\Http\Controllers\ChangeRequestController;
use App\Http\Controllers\CheckInController;
use App\Http\Controllers\ClientPortalController;
use App\Http\Controllers\CrewAssignmentController;
use App\Http\Controllers\CrewMemberController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DataExportController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\LegalController;
use App\Http\Controllers\OrganizationBrandingController;
use App\Http\Controllers\OrganizationMemberController;
use App\Http\Controllers\PaymentTermController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectFileController;
use App\Http\Controllers\ProjectQrController;
use App\Http\Controllers\RundownController;
use App\Http\Controllers\RundownCopyController;
use App\Http\Controllers\RundownImportController;
use App\Http\Controllers\RundownItemController;
use App\Http\Controllers\RundownPreviewController;
use App\Http\Controllers\RundownStreamController;
use App\Http\Controllers\WhatsAppOutboxController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::get('/terms', [LegalController::class, 'terms'])->name('legal.terms');
Route::get('/privacy', [LegalController::class, 'privacy'])->name('legal.privacy');

Route::get('/branding/{organization}/logo', [OrganizationBrandingController::class, 'show'])
    ->middleware('throttle:120,1')
    ->name('branding.logo');

Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirect'])
    ->middleware('guest')
    ->name('auth.google');

Route::get('/auth/google/callback', [GoogleAuthController::class, 'callback'])
    ->middleware('guest')
    ->name('auth.google.callback');

Route::get('/invitations/{token}', [InvitationController::class, 'show'])
    ->middleware('throttle:30,1')
    ->name('invitations.show');

Route::get('/p/{token}', [ClientPortalController::class, 'show'])
    ->middleware('throttle:60,1')
    ->name('portal.show');

Route::post('/p/{token}/unlock', [ClientPortalController::class, 'unlock'])
    ->middleware('throttle:5,15')
    ->name('portal.unlock');

Route::post('/p/{token}/brief/lock', [ClientPortalController::class, 'lockBrief'])
    ->middleware('throttle:10,1')
    ->name('portal.brief.lock');

Route::post('/p/{token}/change-requests', [ClientPortalController::class, 'createChangeRequest'])
    ->middleware('throttle:10,1')
    ->name('portal.change-requests.store');

Route::post('/p/{token}/change-requests/{changeRequest}/approve', [ClientPortalController::class, 'approveChangeRequest'])
    ->middleware('throttle:10,1')
    ->name('portal.change-requests.approve');

Route::post('/p/{token}/contract/accept', [ClientPortalController::class, 'acceptContract'])
    ->middleware('throttle:10,1')
    ->name('portal.contract.accept');

Route::post('/p/{token}/whatsapp-consent', [ClientPortalController::class, 'recordWhatsAppConsent'])
    ->middleware('throttle:10,1')
    ->name('portal.whatsapp-consent');

Route::post('/p/{token}/terms/{term}/proof', [ClientPortalController::class, 'uploadProof'])
    ->middleware('throttle:10,1')
    ->name('portal.terms.proof');

Route::get('/r/{token}', [RundownPreviewController::class, 'show'])
    ->middleware('throttle:120,1')
    ->name('rundown.show');

Route::get('/r/{token}/snapshot', [RundownPreviewController::class, 'snapshot'])
    ->middleware('throttle:120,1')
    ->name('rundown.snapshot');

Route::get('/r/q/{slug}', [RundownPreviewController::class, 'qrShow'])
    ->middleware('throttle:120,1')
    ->name('rundown.qr.show');

Route::get('/r/q/{slug}/snapshot', [RundownPreviewController::class, 'qrSnapshot'])
    ->middleware('throttle:120,1')
    ->name('rundown.qr.snapshot');

Route::get('/r/{token}/stream', [RundownStreamController::class, 'token'])
    ->middleware('throttle:30,1')
    ->name('rundown.stream');

Route::get('/r/q/{slug}/stream', [RundownStreamController::class, 'qr'])
    ->middleware('throttle:30,1')
    ->name('rundown.qr.stream');

Route::get('/checkin/{token}', [CheckInController::class, 'show'])
    ->middleware('throttle:30,1')
    ->name('checkin.show');

Route::post('/checkin/{token}', [CheckInController::class, 'store'])
    ->middleware('throttle:10,1')
    ->name('checkin.store');

Route::get('/files/{file}/download', [ProjectFileController::class, 'download'])
    ->middleware('signed')
    ->name('files.download');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::resource('projects', ProjectController::class)->except(['edit']);

    Route::post('projects/{project}/tokens/rotate', [ProjectController::class, 'rotateTokens'])
        ->name('projects.tokens.rotate');

    Route::post('projects/{project}/complete', [ProjectController::class, 'complete'])
        ->name('projects.complete');

    Route::post('projects/{project}/files', [ProjectFileController::class, 'store'])
        ->name('projects.files.store');

    Route::delete('projects/{project}/files/{file}', [ProjectFileController::class, 'destroy'])
        ->name('projects.files.destroy');

    Route::post('projects/{project}/rundown/import', [RundownImportController::class, 'store'])
        ->name('projects.rundown.import');

    Route::post('projects/{project}/rundown/copy', [RundownCopyController::class, 'store'])
        ->name('projects.rundown.copy');

    Route::post('projects/{project}/rundown/items', [RundownItemController::class, 'store'])
        ->name('projects.rundown.items.store');

    Route::patch('projects/{project}/rundown/items/{item}', [RundownItemController::class, 'update'])
        ->name('projects.rundown.items.update');

    Route::delete('projects/{project}/rundown/items/{item}', [RundownItemController::class, 'destroy'])
        ->name('projects.rundown.items.destroy');

    Route::post('projects/{project}/rundown/reorder', [RundownItemController::class, 'reorder'])
        ->name('projects.rundown.reorder');

    Route::get('projects/{project}/rundown/control', [RundownController::class, 'control'])
        ->name('projects.rundown.control');

    Route::get('projects/{project}/qr/rundown', [ProjectQrController::class, 'rundown'])
        ->name('projects.qr.rundown');

    Route::patch('projects/{project}/rundown/shift', [RundownController::class, 'shift'])
        ->name('projects.rundown.shift');

    Route::post('projects/{project}/rundown/broadcast', [RundownController::class, 'broadcast'])
        ->name('projects.rundown.broadcast');

    Route::patch('projects/{project}/rundown/items/{item}/status', [RundownController::class, 'status'])
        ->name('projects.rundown.status');

    Route::post('projects/{project}/crew', [CrewAssignmentController::class, 'store'])
        ->name('projects.crew.store');

    Route::delete('projects/{project}/crew/{assignment}', [CrewAssignmentController::class, 'destroy'])
        ->name('projects.crew.destroy');

    Route::post('projects/{project}/expenses', [ExpenseController::class, 'store'])
        ->name('projects.expenses.store');

    Route::delete('projects/{project}/expenses/{expense}', [ExpenseController::class, 'destroy'])
        ->name('projects.expenses.destroy');

    Route::post('projects/{project}/terms', [PaymentTermController::class, 'store'])
        ->name('projects.terms.store');

    Route::delete('projects/{project}/terms/{term}', [PaymentTermController::class, 'destroy'])
        ->name('projects.terms.destroy');

    Route::post('projects/{project}/terms/{term}/verify', [PaymentTermController::class, 'verify'])
        ->name('projects.terms.verify');

    Route::put('projects/{project}/brief', [BriefController::class, 'update'])
        ->name('projects.brief.update');

    Route::post('projects/{project}/brief/lock', [BriefController::class, 'lock'])
        ->name('projects.brief.lock');

    Route::post('projects/{project}/change-requests', [ChangeRequestController::class, 'store'])
        ->name('projects.change-requests.store');

    Route::patch('projects/{project}/change-requests/{changeRequest}/fee', [ChangeRequestController::class, 'updateFee'])
        ->name('projects.change-requests.fee');

    Route::post('projects/{project}/change-requests/{changeRequest}/approve', [ChangeRequestController::class, 'approve'])
        ->name('projects.change-requests.approve');

    Route::post('projects/{project}/change-requests/{changeRequest}/reject', [ChangeRequestController::class, 'reject'])
        ->name('projects.change-requests.reject');

    Route::post('invitations/{token}/accept', [InvitationController::class, 'accept'])
        ->name('invitations.accept');

    Route::get('members', [OrganizationMemberController::class, 'index'])
        ->name('members.index');

    Route::get('crew', [CrewMemberController::class, 'index'])
        ->name('crew.index');

    Route::redirect('settings/members', '/members');
    Route::redirect('settings/crew', '/crew');

    Route::get('settings/audit', [AuditLogController::class, 'index'])
        ->name('audit.index');

    Route::get('settings/analytics', [AnalyticsController::class, 'index'])
        ->name('analytics.index');

    Route::get('settings/data', [DataExportController::class, 'index'])
        ->name('data.index');

    Route::get('settings/data/projects.csv', [DataExportController::class, 'projects'])
        ->name('data.projects');

    Route::get('settings/data/audit.csv', [DataExportController::class, 'audit'])
        ->name('data.audit');

    Route::get('settings/data/whatsapp.csv', [DataExportController::class, 'whatsapp'])
        ->name('data.whatsapp');

    Route::get('settings/data/projects/{project}/rundown.csv', [DataExportController::class, 'rundown'])
        ->name('data.rundown');

    Route::get('settings/billing', [BillingController::class, 'index'])
        ->name('billing.index');

    Route::post('settings/billing/checkout', [BillingController::class, 'checkout'])
        ->middleware('throttle:10,1')
        ->name('billing.checkout');

    Route::get('payments/finish', [BillingController::class, 'finish'])
        ->name('payments.finish');

    Route::get('settings/organization', [OrganizationBrandingController::class, 'edit'])
        ->name('organization.edit');

    Route::post('settings/organization/logo', [OrganizationBrandingController::class, 'update'])
        ->middleware('throttle:10,1')
        ->name('organization.logo.update');

    Route::delete('settings/organization/logo', [OrganizationBrandingController::class, 'destroy'])
        ->middleware('throttle:10,1')
        ->name('organization.logo.destroy');

    Route::post('settings/billing/invoices/{invoice}/mark-paid', [BillingController::class, 'markPaid'])
        ->middleware('throttle:10,1')
        ->name('billing.invoices.mark-paid');

    Route::get('settings/billing/invoices/{invoice}/pdf', [BillingController::class, 'pdf'])
        ->name('billing.invoices.pdf');

    Route::get('settings/whatsapp', [WhatsAppOutboxController::class, 'index'])
        ->name('whatsapp.index');

    Route::post('settings/whatsapp', [WhatsAppOutboxController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('whatsapp.store');

    Route::post('settings/whatsapp/{message}/retry', [WhatsAppOutboxController::class, 'retry'])
        ->middleware('throttle:20,1')
        ->name('whatsapp.retry');

    Route::post('members/invite', [OrganizationMemberController::class, 'store'])
        ->name('members.invite');

    Route::delete('members/invitations/{invitation}', [OrganizationMemberController::class, 'destroy'])
        ->name('members.invitations.destroy');

    Route::post('crew', [CrewMemberController::class, 'store'])
        ->name('crew.store');

    Route::delete('crew/{crewMember}', [CrewMemberController::class, 'destroy'])
        ->name('crew.destroy');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
