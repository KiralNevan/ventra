<?php

declare(strict_types=1);

use App\Http\Controllers\ClientPortalController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProjectController;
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

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::resource('projects', ProjectController::class)->except(['edit']);

    Route::post('projects/{project}/tokens/rotate', [ProjectController::class, 'rotateTokens'])
        ->name('projects.tokens.rotate');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
