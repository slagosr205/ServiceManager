<?php

use App\Http\Controllers\ServiceDeploymentController;
use App\Http\Controllers\ServiceManagerController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::get('/', function () {
    return Inertia::render('welcome', [
        'canRegister' => Features::enabled(Features::registration()),
    ]);
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');

    Route::prefix('service-manager')->name('service-manager.')->group(function () {
        Route::get('/', [ServiceManagerController::class, 'index'])->name('index');
        
        Route::post('/start', [ServiceManagerController::class, 'start'])->name('start');
        Route::post('/stop', [ServiceManagerController::class, 'stop'])->name('stop');
        Route::post('/restart', [ServiceManagerController::class, 'restart'])->name('restart');
        Route::post('/update-port', [ServiceManagerController::class, 'updatePort'])->name('update-port');
        
        Route::get('/api/status', [ServiceManagerController::class, 'getStatus']);
        Route::get('/api/logs', [ServiceManagerController::class, 'getLogs']);
    });


    // Rutas de deployment
    Route::prefix('deployment')->name('deployment.')->group(function () {
        Route::post('/deploy', [ServiceDeploymentController::class, 'deploy'])->name('deploy');
        Route::post('/backup', [ServiceDeploymentController::class, 'createBackup'])->name('backup');
        Route::get('/backups', [ServiceDeploymentController::class, 'getBackups'])->name('backups');
        Route::post('/rollback', [ServiceDeploymentController::class, 'rollback'])->name('rollback');
    });
});

require __DIR__.'/settings.php';
