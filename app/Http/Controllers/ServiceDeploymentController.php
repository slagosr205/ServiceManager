<?php
// app/Http/Controllers/ServiceDeploymentController.php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class ServiceDeploymentController extends Controller
{
    private string $serviceManagerUrl;

    public function __construct()
    {
        $this->serviceManagerUrl = config('services.service_manager.url', 'http://localhost:5001');
    }

    /**
     * Desplegar nueva versión del servicio
     */
    public function deploy(Request $request)
    {
        $request->validate([
            'serviceName' => 'required|string',
            'file' => 'required|file|mimes:zip|max:512000', // 500MB max
        ]);

        $serviceName = $request->input('serviceName');
        $file = $request->file('file');

        try {
            Log::info('Iniciando deployment', [
                'service' => $serviceName,
                'file' => $file->getClientOriginalName(),
                'size' => $file->getSize(),
                'user' => auth()->user()?->email
            ]);

            // Crear FormData para enviar al API de .NET
            $response = Http::timeout(300) // 5 minutos para deployment
                ->attach(
                    'file',
                    file_get_contents($file->getRealPath()),
                    $file->getClientOriginalName()
                )
                ->post("{$this->serviceManagerUrl}/api/Deployment/{$serviceName}/deploy", [
                    'deployedBy' => auth()->user()?->email ?? 'unknown'
                ]);

            if ($response->successful()) {
                $data = $response->json();
                
                Log::info('Deployment exitoso', [
                    'service' => $serviceName,
                    'backupId' => $data['backupId'] ?? null
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Deployment completado exitosamente',
                    'data' => $data
                ]);
            }

            $error = $response->json();
            Log::error('Error en deployment', [
                'service' => $serviceName,
                'error' => $error
            ]);

            return response()->json([
                'success' => false,
                'message' => $error['message'] ?? 'Error en deployment',
                'steps' => $error['steps'] ?? []
            ], $response->status());

        } catch (\Exception $e) {
            Log::error('Excepción en deployment', [
                'service' => $serviceName,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Error de conexión: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Crear backup manual
     */
    public function createBackup(Request $request)
    {
        $request->validate([
            'serviceName' => 'required|string'
        ]);

        $serviceName = $request->input('serviceName');

        try {
            $response = Http::timeout(60)
                ->post("{$this->serviceManagerUrl}/api/Deployment/{$serviceName}/backup");

            if ($response->successful()) {
                return response()->json($response->json());
            }

            return response()->json([
                'success' => false,
                'message' => 'Error al crear backup'
            ], $response->status());
        } catch (\Exception $e) {
            Log::error('Error al crear backup', [
                'service' => $serviceName,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Error: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Obtener lista de backups
     */
    public function getBackups(Request $request)
    {
        $serviceName = $request->query('serviceName');

        if (!$serviceName) {
            return response()->json([
                'success' => false,
                'message' => 'serviceName es requerido'
            ], 400);
        }

        try {
            $response = Http::timeout(10)
                ->get("{$this->serviceManagerUrl}/api/Deployment/{$serviceName}/backups");

            if ($response->successful()) {
                return response()->json($response->json());
            }

            return response()->json([
                'success' => false,
                'message' => 'Error al obtener backups'
            ], $response->status());
        } catch (\Exception $e) {
            Log::error('Error al obtener backups', [
                'service' => $serviceName,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Error: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Hacer rollback a un backup
     */
    public function rollback(Request $request)
    {
        $request->validate([
            'serviceName' => 'required|string',
            'backupId' => 'required|string'
        ]);

        $serviceName = $request->input('serviceName');
        $backupId = $request->input('backupId');

        try {
            Log::info('Iniciando rollback', [
                'service' => $serviceName,
                'backupId' => $backupId,
                'user' => auth()->user()?->email
            ]);

            $response = Http::timeout(120)
                ->post("{$this->serviceManagerUrl}/api/Deployment/{$serviceName}/rollback/{$backupId}");

            if ($response->successful()) {
                $data = $response->json();
                
                Log::info('Rollback exitoso', [
                    'service' => $serviceName,
                    'backupId' => $backupId
                ]);

                return response()->json($data);
            }

            return response()->json([
                'success' => false,
                'message' => 'Error en rollback'
            ], $response->status());
        } catch (\Exception $e) {
            Log::error('Error en rollback', [
                'service' => $serviceName,
                'backupId' => $backupId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Error: ' . $e->getMessage()
            ], 500);
        }
    }
}