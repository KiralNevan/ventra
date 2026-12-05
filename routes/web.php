<?php

declare(strict_types=1);

use App\Http\Controllers\ClientPortalController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectFileController;
use App\Http\Controllers\RundownCopyController;
use App\Http\Controllers\RundownImportController;
use App\Http\Controllers\RundownPreviewController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::get('/p/{token}', [ClientPortalController::class, 'show'])
    ->middleware('throttle:60,1')
    ->name('portal.show');

Route::post('/p/{token}/unlock', [ClientPortalController::class, 'unlock'])
    ->middleware('throttle:5,15')
    ->name('portal.unlock');

Route::get('/r/{token}', [RundownPreviewController::class, 'show'])
    ->middleware('throttle:120,1')
    ->name('rundown.show');

Route::get('/files/{file}/download', [ProjectFileController::class, 'download'])
    ->middleware('signed')
    ->name('files.download');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::resource('projects', ProjectController::class)->except(['edit']);

    Route::post('projects/{project}/tokens/rotate', [ProjectController::class, 'rotateTokens'])
        ->name('projects.tokens.rotate');

    Route::post('projects/{project}/files', [ProjectFileController::class, 'store'])
        ->name('projects.files.store');

    Route::delete('projects/{project}/files/{file}', [ProjectFileController::class, 'destroy'])
        ->name('projects.files.destroy');

    Route::post('projects/{project}/rundown/import', [RundownImportController::class, 'store'])
        ->name('projects.rundown.import');

    Route::post('projects/{project}/rundown/copy', [RundownCopyController::class, 'store'])
        ->name('projects.rundown.copy');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
