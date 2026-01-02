<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class ServiceManagerController extends Controller
{
    private string $serviceManagerUrl;
    private int $timeout = 30;

    public function __construct()
    {
        $this->serviceManagerUrl = config('services.service_manager.url', 'http://localhost:5001');
    }

    /**
     * Mostrar página principal del Service Manager
     */
    public function index(): Response
    {
        try {
            $response = Http::timeout(10)
                ->get("{$this->serviceManagerUrl}/api/Service/managed");
            
            if ($response->successful()) {
                $data = $response->json();
                $services = $data['data'] ?? [];
            } else {
                $services = [];
            }

            return Inertia::render('ServiceManager/Index', [
                'services' => $services,
                'serviceManagerUrl' => $this->serviceManagerUrl
            ]);
        } catch (\Exception $e) {
            Log::error('Error al conectar con Service Manager API', [
                'url' => $this->serviceManagerUrl,
                'error' => $e->getMessage()
            ]);

            return Inertia::render('ServiceManager/Index', [
                'error' => 'No se pudo conectar con el Service Manager API. Verifique que el servicio esté corriendo.',
                'services' => [],
                'serviceManagerUrl' => $this->serviceManagerUrl
            ]);
        }
    }

    /**
     * Obtener estado del servicio en tiempo real
     */
    public function getStatus(Request $request)
    {
        // IMPORTANTE: Obtener serviceName del request
        $serviceName = $request->query('serviceName');
        
        if (!$serviceName) {
            return response()->json([
                'success' => false,
                'message' => 'serviceName es requerido'
            ], 400);
        }

        try {
            $response = Http::timeout(5)
                ->get("{$this->serviceManagerUrl}/api/Service/{$serviceName}/status");
            
            if ($response->successful()) {
                return response()->json($response->json());
            }

            return response()->json([
                'success' => false,
                'message' => 'Error al obtener estado del servicio'
            ], $response->status());
        } catch (\Exception $e) {
            Log::error('Error al obtener estado del servicio', [
                'service' => $serviceName,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Error de conexión con Service Manager API: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Iniciar servicio
     */
    public function start(Request $request)
    {
        // IMPORTANTE: Validar y obtener serviceName del request
        $request->validate([
            'serviceName' => 'required|string'
        ]);

        $serviceName = $request->input('serviceName');

        try {
            Log::info('Iniciando servicio', [
                'service' => $serviceName,
                'user' => auth()->user()?->email
            ]);

            $response = Http::timeout($this->timeout)
                ->post("{$this->serviceManagerUrl}/api/Service/{$serviceName}/start");
            
            if ($response->successful()) {
                $data = $response->json();
                
                if ($data['success']) {
                    Log::info('Servicio iniciado exitosamente', [
                        'service' => $serviceName
                    ]);
                    return back()->with('success', "Servicio {$serviceName} iniciado correctamente");
                }

                return back()->with('error', $data['message'] ?? 'Error al iniciar servicio');
            }

            return back()->with('error', 'Error al comunicarse con el Service Manager');
        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('Timeout al iniciar servicio', [
                'service' => $serviceName,
                'timeout' => $this->timeout,
                'error' => $e->getMessage()
            ]);

            return back()->with('error', 'Timeout: El servicio está tardando más de lo esperado en iniciar. Verifica el estado manualmente.');
        } catch (\Exception $e) {
            Log::error('Error al iniciar servicio', [
                'service' => $serviceName,
                'error' => $e->getMessage()
            ]);

            return back()->with('error', 'Error de conexión: ' . $e->getMessage());
        }
    }

    /**
     * Detener servicio
     */
    public function stop(Request $request)
    {
        // IMPORTANTE: Validar y obtener serviceName del request
        $request->validate([
            'serviceName' => 'required|string'
        ]);

        $serviceName = $request->input('serviceName');

        try {
            Log::info('Deteniendo servicio', [
                'service' => $serviceName,
                'user' => auth()->user()?->email
            ]);

            $response = Http::timeout($this->timeout)
                ->post("{$this->serviceManagerUrl}/api/Service/{$serviceName}/stop");
            
            if ($response->successful()) {
                $data = $response->json();
                
                if ($data['success']) {
                    Log::info('Servicio detenido exitosamente', [
                        'service' => $serviceName
                    ]);
                    return back()->with('success', "Servicio {$serviceName} detenido correctamente");
                }

                return back()->with('error', $data['message'] ?? 'Error al detener servicio');
            }

            return back()->with('error', 'Error al comunicarse con el Service Manager');
        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('Timeout al detener servicio', [
                'service' => $serviceName,
                'timeout' => $this->timeout,
                'error' => $e->getMessage()
            ]);

            return back()->with('error', 'Timeout: El servicio está tardando más de lo esperado en detenerse. Verifica el estado manualmente.');
        } catch (\Exception $e) {
            Log::error('Error al detener servicio', [
                'service' => $serviceName,
                'error' => $e->getMessage()
            ]);

            return back()->with('error', 'Error de conexión: ' . $e->getMessage());
        }
    }

    /**
     * Reiniciar servicio
     */
    public function restart(Request $request)
    {
        // IMPORTANTE: Validar y obtener serviceName del request
        $request->validate([
            'serviceName' => 'required|string'
        ]);

        $serviceName = $request->input('serviceName');

        try {
            Log::info('Reiniciando servicio', [
                'service' => $serviceName,
                'user' => auth()->user()?->email
            ]);

            $response = Http::timeout($this->timeout)
                ->post("{$this->serviceManagerUrl}/api/Service/{$serviceName}/restart");
            
            if ($response->successful()) {
                $data = $response->json();
                
                if ($data['success']) {
                    Log::info('Servicio reiniciado exitosamente', [
                        'service' => $serviceName
                    ]);
                    return back()->with('success', "Servicio {$serviceName} reiniciado correctamente");
                }

                return back()->with('error', $data['message'] ?? 'Error al reiniciar servicio');
            }

            return back()->with('error', 'Error al comunicarse con el Service Manager');
        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('Timeout al reiniciar servicio', [
                'service' => $serviceName,
                'timeout' => $this->timeout,
                'error' => $e->getMessage()
            ]);

            return back()->with('error', 'Timeout: El servicio está tardando más de lo esperado en reiniciar. Verifica el estado manualmente.');
        } catch (\Exception $e) {
            Log::error('Error al reiniciar servicio', [
                'service' => $serviceName,
                'error' => $e->getMessage()
            ]);

            return back()->with('error', 'Error de conexión: ' . $e->getMessage());
        }
    }

    /**
     * Obtener logs del servicio
     */
    public function getLogs(Request $request)
    {
        $lines = $request->get('lines', 100);
        $serviceName = $request->get('serviceName');

        if (!$serviceName) {
            return response()->json([
                'success' => false,
                'message' => 'serviceName es requerido'
            ], 400);
        }

        try {
            $response = Http::timeout(10)
                ->get("{$this->serviceManagerUrl}/api/Logs/{$serviceName}", [
                    'lines' => $lines
                ]);
            
            if ($response->successful()) {
                return response()->json($response->json());
            }

            return response()->json([
                'success' => false,
                'message' => 'Error al obtener logs'
            ], $response->status());
        } catch (\Exception $e) {
            Log::error('Error al obtener logs', [
                'service' => $serviceName,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Error de conexión: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Actualizar puerto del servicio
     */
    public function updatePort(Request $request)
    {
        $request->validate([
            'port' => 'required|integer|min:1024|max:65535',
            'serviceName' => 'required|string'
        ]);

        $serviceName = $request->input('serviceName');

        try {
            Log::info('Actualizando puerto', [
                'service' => $serviceName,
                'port' => $request->port,
                'user' => auth()->user()?->email
            ]);

            $response = Http::timeout(30)
                ->post("{$this->serviceManagerUrl}/api/Configuration/{$serviceName}/port", [
                    'port' => $request->port,
                    'restartService' => true
                ]);
            
            if ($response->successful()) {
                $data = $response->json();
                
                if ($data['success']) {
                    Log::info('Puerto actualizado exitosamente', [
                        'service' => $serviceName,
                        'port' => $request->port
                    ]);
                    return back()->with('success', "Puerto actualizado correctamente para {$serviceName}. El servicio se está reiniciando...");
                }

                return back()->with('error', $data['message'] ?? 'Error al actualizar puerto');
            }

            return back()->with('error', 'Error al comunicarse con el Service Manager');
        } catch (\Exception $e) {
            Log::error('Error al actualizar puerto', [
                'service' => $serviceName,
                'port' => $request->port,
                'error' => $e->getMessage()
            ]);

            return back()->with('error', 'Error de conexión: ' . $e->getMessage());
        }
    }
}