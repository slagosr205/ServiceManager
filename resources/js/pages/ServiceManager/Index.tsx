// resources/js/Pages/ServiceManager/Index.tsx
import { useState, useEffect, useCallback, useRef } from 'react';
import { Head, router } from '@inertiajs/react';

import { ServiceManagerProps, ManagedService } from '@/types';
import {
    Play,
    Square,
    RotateCw,
    Settings,
    FileText,
    Activity,
    Server,
    AlertCircle,
    CheckCircle,
    Clock,
    Zap,
    Info,
    HelpCircle,
    Loader2,
    Wifi,
    WifiOff,
    Shield,
    Timer,
    ChevronRight,
    List,
    Package
} from 'lucide-react';
import axios from 'axios';
import LogsModal from './Partials/LogsModal';
import ConfigModal from './Partials/ConfigModal';
import ConfirmModal from './Partials/ConfirmModal';
import { toast } from 'sonner';
import AppLayout from '@/layouts/app-layout';
import DeploymentModal from './Partials/DeploymentModal';

export default function ServiceManagerIndex({
    auth,
    services: initialServices,
    serviceManagerUrl,
    error
}: ServiceManagerProps) {
    const [services, setServices] = useState<ManagedService[]>(initialServices);
    const [selectedService, setSelectedService] = useState<ManagedService | null>(
        initialServices[0] || null
    );

    // NUEVO: Usar ref para mantener el serviceName seleccionado
    const selectedServiceNameRef = useRef<string | null>(
        initialServices[0]?.serviceInfo.serviceName || null
    );
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [loading, setLoading] = useState<string | null>(null);
    const [showLogsModal, setShowLogsModal] = useState(false);
    const [showConfigModal, setShowConfigModal] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState<'start' | 'stop' | 'restart' | null>(null);
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
    const [isConnected, setIsConnected] = useState(true);
    const [refreshCount, setRefreshCount] = useState(0);
    const [showServiceList, setShowServiceList] = useState(false);
    const [showDeploymentModal, setShowDeploymentModal] = useState(false);
    // Actualizar el ref cuando cambia selectedService
    useEffect(() => {
        if (selectedService) {
            selectedServiceNameRef.current = selectedService.serviceInfo.serviceName;
        }
    }, [selectedService]);

    // En Index.tsx - Actualizar refreshAllServices
    const refreshAllServices = useCallback(async () => {
        try {
            const response = await axios.get(
                `${serviceManagerUrl}/api/Service/managed`,
                {
                    timeout: 15000  // AUMENTADO: 15 segundos en lugar de 5
                }
            );

            if (response.data.success) {
                const updatedServices = response.data.data;
                setServices(updatedServices);

                if (selectedServiceNameRef.current) {
                    const updated = updatedServices.find(
                        (s: ManagedService) => s.serviceInfo.serviceName === selectedServiceNameRef.current
                    );
                    if (updated) {
                        setSelectedService(updated);
                    }
                }

                setLastUpdate(new Date());
                setIsConnected(true);
                setRefreshCount(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Error al actualizar servicios:', error);

            // Mejor logging del error
            if (error.code === 'ECONNABORTED') {
                console.error('Timeout: El Service Manager API no respondió a tiempo');
            } else if (error.response) {
                console.error('Error de respuesta:', error.response.status, error.response.data);
            } else if (error.request) {
                console.error('No se recibió respuesta del servidor');
            }

            setIsConnected(false);
        }
    }, [serviceManagerUrl]);

    useEffect(() => {
        if (autoRefresh) {
            const interval = setInterval(refreshAllServices, 3000);
            return () => clearInterval(interval);
        }
    }, [autoRefresh, refreshAllServices])
    const handleServiceAction = async (action: 'start' | 'stop' | 'restart') => {
        if (!selectedService) return;

        setLoading(action);

        const actionMessages = {
            start: { loading: 'Iniciando servicio...', success: '¡Servicio iniciado correctamente!' },
            stop: { loading: 'Deteniendo servicio...', success: 'Servicio detenido correctamente' },
            restart: { loading: 'Reiniciando servicio...', success: '¡Servicio reiniciado correctamente!' }
        };

        toast.loading(actionMessages[action].loading, { id: action });

        router.post(
            `/service-manager/${action}`,
            { serviceName: selectedService.serviceInfo.serviceName },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(actionMessages[action].success, { id: action });
                    setTimeout(refreshAllServices, 2000);
                },
                onError: (errors) => {
                    toast.error(Object.values(errors)[0] as string, { id: action });
                },
                onFinish: () => {
                    setLoading(null);
                    setShowConfirmModal(false);
                    setConfirmAction(null);
                }
            }
        );
    };

    const requestAction = (action: 'start' | 'stop' | 'restart') => {
        setConfirmAction(action);
        setShowConfirmModal(true);
    };

    // ACTUALIZADO: handleServiceSelect también actualiza el ref
    const handleServiceSelect = (service: ManagedService) => {
        setSelectedService(service);
        selectedServiceNameRef.current = service.serviceInfo.serviceName;
        setShowServiceList(false);
    };

    const getStatusColor = (status?: string) => {
        switch (status) {
            case 'Running':
                return 'from-emerald-400 to-green-500';
            case 'Stopped':
                return 'from-rose-400 to-red-500';
            case 'Starting':
            case 'Stopping':
                return 'from-amber-400 to-orange-500';
            default:
                return 'from-slate-400 to-gray-500';
        }
    };

    const getStatusBadgeColor = (status?: string) => {
        switch (status) {
            case 'Running':
                return 'bg-emerald-100 text-emerald-700 border-emerald-300';
            case 'Stopped':
                return 'bg-rose-100 text-rose-700 border-rose-300';
            case 'Starting':
            case 'Stopping':
                return 'bg-amber-100 text-amber-700 border-amber-300';
            default:
                return 'bg-slate-100 text-slate-700 border-slate-300';
        }
    };

    const getStatusIcon = (status?: string) => {
        switch (status) {
            case 'Running':
                return <CheckCircle className="w-6 h-6 text-emerald-500" />;
            case 'Stopped':
                return <Square className="w-6 h-6 text-rose-500" />;
            case 'Starting':
            case 'Stopping':
                return <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />;
            default:
                return <HelpCircle className="w-6 h-6 text-slate-500" />;
        }
    };

    const getStatusMessage = (status?: string) => {
        switch (status) {
            case 'Running':
                return 'El servicio está operando normalmente';
            case 'Stopped':
                return 'El servicio está detenido';
            case 'Starting':
                return 'El servicio se está iniciando...';
            case 'Stopping':
                return 'El servicio se está deteniendo...';
            default:
                return 'Estado desconocido';
        }
    };

    // Agregar esta función después de las otras funciones helper
    const getConnectionStatusColor = () => {
        if (!isConnected) {
            return 'from-slate-400 to-gray-500';
        }
        return getStatusColor(status?.status);
    };

    const getConnectionStatusMessage = () => {
        if (!isConnected) {
            return 'No se puede verificar el estado - Service Manager desconectado';
        }
        return getStatusMessage(status?.status);
    };

    // Reemplazar la sección del Main Service Panel por esta versión mejorada:

    if (error) {
        return (
            <AppLayout >
                <Head title="Service Manager - Error" />
                <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-cyan-50 flex items-center justify-center p-6">
                    <div className="max-w-2xl w-full">
                        <div className="bg-white/90 backdrop-blur-sm border-2 border-rose-200 rounded-2xl p-8 shadow-xl">
                            <div className="flex items-start gap-4 mb-6">
                                <div className="bg-rose-100 p-4 rounded-xl">
                                    <WifiOff className="w-8 h-8 text-rose-600" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-2xl font-bold text-slate-900 mb-2">
                                        No se pudo conectar
                                    </h3>
                                    <p className="text-slate-700 leading-relaxed">
                                        {error}
                                    </p>
                                </div>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-6 mb-6 border border-slate-200">
                                <p className="text-sm text-slate-900 font-semibold mb-3 flex items-center gap-2">
                                    <Info className="w-4 h-4 text-blue-600" />
                                    ¿Qué puedes hacer?
                                </p>
                                <ul className="space-y-2 text-sm text-slate-700">
                                    <li className="flex items-start gap-2">
                                        <span className="text-blue-600 mt-1 font-semibold">1.</span>
                                        <span>Verificar que el Service Manager API esté corriendo en: <code className="text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded font-mono">{serviceManagerUrl}</code></span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-blue-600 mt-1 font-semibold">2.</span>
                                        <span>Revisar los logs del servicio en Windows</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-blue-600 mt-1 font-semibold">3.</span>
                                        <span>Verificar que el puerto 5001 no esté siendo usado por otra aplicación</span>
                                    </li>
                                </ul>
                            </div>

                            <button
                                onClick={() => window.location.reload()}
                                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-blue-500/30"
                            >
                                <RotateCw className="w-5 h-5" />
                                Reintentar conexión
                            </button>
                        </div>
                    </div>
                </div>
            </AppLayout>
        );
    }



    if (!selectedService || services.length === 0) {
        return (
            <AppLayout>
                <Head title="Service Manager" />
                <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-cyan-50 flex items-center justify-center p-6">
                    <div className="max-w-xl w-full text-center">
                        <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-2xl p-12 shadow-xl">
                            <div className="bg-slate-100 w-24 h-24 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <Server className="w-12 h-12 text-slate-600" />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-900 mb-3">
                                No hay servicios configurados
                            </h3>
                            <p className="text-slate-700 mb-6 leading-relaxed">
                                Configura al menos un servicio en el archivo <code className="text-cyan-700 bg-cyan-50 px-2 py-1 rounded">appsettings.json</code> del Service Manager API
                            </p>
                            <div className="bg-slate-50 rounded-xl p-4 text-left border border-slate-200">
                                <p className="text-xs text-slate-700 mb-2 flex items-center gap-2 font-semibold">
                                    <Info className="w-4 h-4 text-blue-600" />
                                    Ejemplo de configuración:
                                </p>
                                <pre className="text-xs text-emerald-700 overflow-x-auto">
                                    {`"ManagedServices": {
  "SWPMSHQ": {
    "ServiceName": "SWPMSHQ",
    "DisplayName": "Mi Servicio",
    "Port": 5000
  }
}`}
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>
            </AppLayout>
        );
    }

    const status = selectedService.status;
    const isRunning = status?.status === 'Running';
    const isStopped = status?.status === 'Stopped';
    const isTransitioning = status?.status === 'Starting' || status?.status === 'Stopping';

    const runningCount = services.filter(s => s.status?.status === 'Running').length;
    const stoppedCount = services.filter(s => s.status?.status === 'Stopped').length;

    return (
        <AppLayout>
            <Head title="Service Manager" />

            <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-cyan-50">
                <div className="py-8">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                        {/* Header */}
                        <div className="mb-8">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>

                                    <p className="text-slate-700 flex items-center gap-2 font-medium">
                                        <Server className="w-4 h-4" />
                                        Administrando {services.length} {services.length === 1 ? 'servicio' : 'servicios'}
                                        <span className="text-slate-400">•</span>
                                        <span className="text-emerald-600">{runningCount} activos</span>
                                        <span className="text-slate-400">•</span>
                                        <span className="text-rose-600">{stoppedCount} detenidos</span>
                                    </p>
                                </div>

                                <div className="flex items-center gap-3">
                                    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border-2 shadow-sm ${isConnected
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                        : 'bg-rose-50 border-rose-300 text-rose-700'
                                        }`}>
                                        {isConnected ? (
                                            <>
                                                <Wifi className="w-4 h-4 animate-pulse" />
                                                <span className="text-sm font-semibold">Conectado</span>
                                            </>
                                        ) : (
                                            <>
                                                <WifiOff className="w-4 h-4" />
                                                <span className="text-sm font-semibold">Desconectado</span>
                                            </>
                                        )}
                                    </div>

                                    <button
                                        onClick={() => setAutoRefresh(!autoRefresh)}
                                        className={`
                                            group relative px-4 py-2 rounded-xl border-2 font-semibold transition-all duration-200 shadow-sm
                                            ${autoRefresh
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-emerald-200'
                                                : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                                            }
                                        `}
                                    >
                                        <div className="flex items-center gap-2">
                                            <Activity className={`w-4 h-4 ${autoRefresh ? 'animate-pulse' : ''}`} />
                                            <span className="hidden sm:inline">Auto-refresh</span>
                                            <span className="text-xs font-bold">{autoRefresh ? 'ON' : 'OFF'}</span>
                                        </div>

                                        <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block z-10">
                                            <div className="bg-slate-900 text-white text-xs px-3 py-2 rounded-lg shadow-xl border border-slate-700 whitespace-nowrap">
                                                {autoRefresh ? 'Actualización automática cada 3s' : 'Actualización manual'}
                                                <div className="absolute top-full right-4 w-2 h-2 bg-slate-900 transform rotate-45 -mt-1 border-r border-b border-slate-700"></div>
                                            </div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Services Selector */}
                        {services.length > 1 && (
                            <div className="mb-6">
                                <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl p-4 shadow-lg">
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                                            <List className="w-4 h-4 text-blue-600" />
                                            Seleccionar servicio
                                        </h3>
                                        <button
                                            onClick={() => setShowServiceList(!showServiceList)}
                                            className="text-cyan-600 hover:text-cyan-700 text-sm font-semibold flex items-center gap-1"
                                        >
                                            {showServiceList ? 'Ocultar' : 'Ver todos'}
                                            <ChevronRight className={`w-4 h-4 transition-transform ${showServiceList ? 'rotate-90' : ''}`} />
                                        </button>
                                    </div>

                                    {showServiceList ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {services.map((service) => (
                                                <button
                                                    key={service.serviceInfo.serviceName}
                                                    onClick={() => handleServiceSelect(service)}
                                                    className={`
                                                        text-left p-4 rounded-xl border-2 transition-all duration-200 shadow-sm
                                                        ${selectedService?.serviceInfo.serviceName === service.serviceInfo.serviceName
                                                            ? 'bg-blue-50 border-blue-300 shadow-blue-200'
                                                            : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
                                                        }
                                                    `}
                                                >
                                                    <div className="flex items-start justify-between mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <div className={`w-2.5 h-2.5 rounded-full ${service.status?.status === 'Running' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                                                                }`}></div>
                                                            <span className="font-bold text-slate-900 text-sm">
                                                                {service.serviceInfo.displayName}
                                                            </span>
                                                        </div>
                                                        {selectedService?.serviceInfo.serviceName === service.serviceInfo.serviceName && (
                                                            <CheckCircle className="w-4 h-4 text-blue-600" />
                                                        )}
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs text-slate-600 font-mono">
                                                            {service.serviceInfo.serviceName}
                                                        </span>
                                                        <span className={`text-xs px-2 py-1 rounded-lg border font-semibold ${getStatusBadgeColor(service.status?.status)}`}>
                                                            {service.status?.status || 'Unknown'}
                                                        </span>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-3 h-3 rounded-full ${isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                                                    }`}></div>
                                                <div>
                                                    <div className="font-bold text-slate-900">
                                                        {selectedService.serviceInfo.displayName}
                                                    </div>
                                                    <div className="text-xs text-slate-600 font-mono">
                                                        {selectedService.serviceInfo.serviceName}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className={`text-sm px-3 py-1.5 rounded-xl border-2 font-bold ${getStatusBadgeColor(status?.status)}`}>
                                                {status?.status || 'Unknown'}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-12 gap-6">

                            {/* Main Service Panel */}
                            <div className="col-span-12 lg:col-span-8 space-y-6">

                                {/* Status Card Principal */}
                                {/* Status Card Principal - ACTUALIZADO */}
                                <div className="bg-white/90 backdrop-blur-sm border-2 border-slate-200 rounded-2xl overflow-hidden shadow-xl">

                                    <div className={`bg-gradient-to-r ${getConnectionStatusColor()} p-8 ${!isConnected ? 'opacity-75' : ''}`}>
                                        <div className="flex items-start justify-between flex-wrap gap-4">
                                            <div className="flex items-start gap-4 flex-1">
                                                <div className="bg-white/30 p-4 rounded-xl backdrop-blur-sm border border-white/40 shadow-lg">
                                                    {!isConnected ? (
                                                        <WifiOff className="w-6 h-6 text-white" />
                                                    ) : (
                                                        getStatusIcon(status?.status)
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    <h2 className="text-3xl font-bold text-white mb-2 drop-shadow-lg">
                                                        {selectedService.serviceInfo.displayName}
                                                    </h2>
                                                    <p className="text-white text-sm mb-3 drop-shadow">
                                                        {getConnectionStatusMessage()}
                                                    </p>
                                                    <div className="flex items-center gap-2 text-white text-xs font-mono bg-white/20 px-3 py-1.5 rounded-lg inline-flex border border-white/30 shadow backdrop-blur-sm">
                                                        <Shield className="w-3 h-3" />
                                                        {selectedService.serviceInfo.serviceName}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="bg-white/30 px-6 py-4 rounded-xl backdrop-blur-sm border border-white/40 shadow-lg">
                                                <div className="text-white text-xs uppercase tracking-wider mb-2 font-bold">
                                                    Estado actual
                                                </div>
                                                <div className="text-3xl font-bold text-white flex items-center gap-2 drop-shadow-lg">
                                                    {!isConnected ? (
                                                        <>
                                                            <WifiOff className="w-6 h-6" />
                                                            <span className="text-xl">Sin conexión</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            {status?.status || 'Unknown'}
                                                            {isTransitioning && (
                                                                <Loader2 className="w-6 h-6 animate-spin" />
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Service Info Grid - ACTUALIZADO con estado de conexión */}
                                    <div className="p-8">
                                        {!isConnected && (
                                            <div className="mb-6 bg-rose-50 border-2 border-rose-300 rounded-xl p-5">
                                                <div className="flex items-start gap-3">
                                                    <AlertCircle className="w-6 h-6 text-rose-600 flex-shrink-0 mt-0.5" />
                                                    <div>
                                                        <h4 className="font-bold text-rose-900 mb-1 text-lg">
                                                            Service Manager API no disponible
                                                        </h4>
                                                        <p className="text-sm text-rose-700 mb-3">
                                                            No se puede conectar con el Service Manager API. Los datos mostrados pueden estar desactualizados.
                                                        </p>
                                                        <button
                                                            onClick={refreshAllServices}
                                                            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg transition-colors flex items-center gap-2 text-sm"
                                                        >
                                                            <RotateCw className="w-4 h-4" />
                                                            Reintentar conexión
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 ${!isConnected ? 'opacity-50' : ''}`}>
                                            <div className="bg-gradient-to-br from-slate-50 to-blue-50 p-5 rounded-xl border-2 border-slate-200 hover:border-blue-300 transition-all group shadow-sm">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="text-slate-700 text-xs uppercase tracking-wider font-bold">Inicio</div>
                                                    <Timer className="w-4 h-4 text-slate-500 group-hover:text-blue-600 transition-colors" />
                                                </div>
                                                <div className="text-slate-900 font-bold text-lg">
                                                    {isConnected ? (status?.startType || 'N/A') : 'N/A'}
                                                </div>
                                                {!isConnected && (
                                                    <div className="text-xs text-rose-600 font-medium mt-1">Sin conexión</div>
                                                )}
                                            </div>

                                            <div className="bg-gradient-to-br from-slate-50 to-cyan-50 p-5 rounded-xl border-2 border-slate-200 hover:border-cyan-300 transition-all group shadow-sm">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="text-slate-700 text-xs uppercase tracking-wider font-bold">Puerto</div>
                                                    <Zap className="w-4 h-4 text-slate-500 group-hover:text-cyan-600 transition-colors" />
                                                </div>
                                                <div className="text-slate-900 font-bold text-lg font-mono">
                                                    {selectedService.serviceInfo.port}
                                                </div>
                                            </div>

                                            <div className="bg-gradient-to-br from-slate-50 to-purple-50 p-5 rounded-xl border-2 border-slate-200 hover:border-purple-300 transition-all group shadow-sm">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="text-slate-700 text-xs uppercase tracking-wider font-bold">PID</div>
                                                    <Info className="w-4 h-4 text-slate-500 group-hover:text-purple-600 transition-colors" />
                                                </div>
                                                <div className="text-slate-900 font-bold text-lg font-mono">
                                                    {isConnected ? (status?.processId || 'N/A') : 'N/A'}
                                                </div>
                                                {!isConnected && (
                                                    <div className="text-xs text-rose-600 font-medium mt-1">Sin conexión</div>
                                                )}
                                            </div>

                                            <div className="bg-gradient-to-br from-slate-50 to-emerald-50 p-5 rounded-xl border-2 border-slate-200 hover:border-emerald-300 transition-all group shadow-sm">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="text-slate-700 text-xs uppercase tracking-wider font-bold">Actualizaciones</div>
                                                    <Activity className="w-4 h-4 text-slate-500 group-hover:text-emerald-600 transition-colors" />
                                                </div>
                                                <div className="text-slate-900 font-bold text-lg">
                                                    {refreshCount}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Control Buttons - ACTUALIZADO con disabled cuando está desconectado */}
                                        <div className="space-y-3">
                                            <p className="text-slate-700 text-sm font-bold mb-3 flex items-center gap-2">
                                                <Settings className="w-4 h-4 text-blue-600" />
                                                Controles del servicio
                                                {!isConnected && (
                                                    <span className="text-xs text-rose-600 font-normal ml-2">
                                                        (Deshabilitado - Sin conexión con Service Manager)
                                                    </span>
                                                )}
                                            </p>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <button
                                                    onClick={() => requestAction('start')}
                                                    disabled={!isConnected || loading !== null || isRunning || isTransitioning}
                                                    className="
                                                        group relative flex items-center justify-center gap-3 
                                                        px-6 py-4 bg-gradient-to-r from-emerald-500 to-green-600 
                                                        hover:from-emerald-600 hover:to-green-700
                                                        disabled:from-slate-300 disabled:to-slate-400
                                                        disabled:cursor-not-allowed
                                                        text-white font-bold rounded-xl 
                                                        transition-all duration-200 shadow-lg 
                                                        hover:shadow-emerald-500/50 hover:scale-105
                                                        disabled:hover:scale-100 disabled:shadow-none
                    "
                                                >
                                                    {loading === 'start' ? (
                                                        <>
                                                            <Loader2 className="w-5 h-5 animate-spin" />
                                                            <span>Iniciando...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Play className="w-5 h-5" />
                                                            <span>Iniciar</span>
                                                        </>
                                                    )}
                                                </button>

                                                <button
                                                    onClick={() => requestAction('stop')}
                                                    disabled={!isConnected || loading !== null || isStopped || isTransitioning}
                                                    className="
                                                        group relative flex items-center justify-center gap-3 
                                                        px-6 py-4 bg-gradient-to-r from-rose-500 to-red-600 
                                                        hover:from-rose-600 hover:to-red-700
                                                        disabled:from-slate-300 disabled:to-slate-400
                                                        disabled:cursor-not-allowed
                                                        text-white font-bold rounded-xl 
                                                        transition-all duration-200 shadow-lg 
                                                        hover:shadow-rose-500/50 hover:scale-105
                                                        disabled:hover:scale-100 disabled:shadow-none
                                                    "
                                                >
                                                    {loading === 'stop' ? (
                                                        <>
                                                            <Loader2 className="w-5 h-5 animate-spin" />
                                                            <span>Deteniendo...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Square className="w-5 h-5" />
                                                            <span>Detener</span>
                                                        </>
                                                    )}
                                                </button>

                                                <button
                                                    onClick={() => requestAction('restart')}
                                                    disabled={!isConnected || loading !== null || isTransitioning}
                                                    className="
                                                        group relative flex items-center justify-center gap-3 
                                                        px-6 py-4 bg-gradient-to-r from-blue-500 to-cyan-600 
                                                        hover:from-blue-600 hover:to-cyan-700
                                                        disabled:from-slate-300 disabled:to-slate-400
                                                        disabled:cursor-not-allowed
                                                        text-white font-bold rounded-xl 
                                                        transition-all duration-200 shadow-lg 
                                                        hover:shadow-blue-500/50 hover:scale-105
                                                        disabled:hover:scale-100 disabled:shadow-none
                                                    "
                                                >
                                                    {loading === 'restart' ? (
                                                        <>
                                                            <Loader2 className="w-5 h-5 animate-spin" />
                                                            <span>Reiniciando...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <RotateCw className="w-5 h-5" />
                                                            <span>Reiniciar</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>

                                            <p className="text-xs text-slate-600 text-center pt-2 font-medium">
                                                {!isConnected && '⚠️ Service Manager desconectado - No se pueden ejecutar acciones'}
                                                {isConnected && isRunning && '✓ El servicio está funcionando correctamente'}
                                                {isConnected && isStopped && 'ℹ El servicio está detenido'}
                                                {isConnected && isTransitioning && '⏳ Espera a que termine la operación actual'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Service Details */}
                                <div className="bg-white/90 backdrop-blur-sm border-2 border-slate-200 rounded-xl p-6 shadow-lg">
                                    <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                                        <Info className="w-5 h-5 text-cyan-600" />
                                        Detalles técnicos
                                    </h3>

                                    <div className="space-y-3">
                                        <div className="flex items-start justify-between py-3 border-b-2 border-slate-200 group hover:bg-blue-50 px-3 -mx-3 rounded-lg transition-colors">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-blue-500 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                                                <span className="text-slate-700 text-sm font-semibold">Ejecutable</span>
                                            </div>
                                            <span className="text-slate-900 text-sm font-mono text-right max-w-md truncate">
                                                {selectedService.serviceInfo.executablePath}
                                            </span>
                                        </div>

                                        <div className="flex items-start justify-between py-3 border-b-2 border-slate-200 group hover:bg-emerald-50 px-3 -mx-3 rounded-lg transition-colors">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                                                <span className="text-slate-700 text-sm font-semibold">Configuración</span>
                                            </div>
                                            <span className="text-slate-900 text-sm font-mono text-right max-w-md truncate">
                                                {selectedService.serviceInfo.configPath}
                                            </span>
                                        </div>

                                        <div className="flex items-start justify-between py-3 group hover:bg-amber-50 px-3 -mx-3 rounded-lg transition-colors">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                                                <span className="text-slate-700 text-sm font-semibold">Logs</span>
                                            </div>
                                            <span className="text-slate-900 text-sm font-mono text-right max-w-md truncate">
                                                {selectedService.serviceInfo.logPath}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Sidebar */}
                            <div className="col-span-12 lg:col-span-4 space-y-4">

                                {/* Quick Actions */}
                                {/* Quick Actions - ACTUALIZADO */}
                                <div className="bg-white/90 backdrop-blur-sm border-2 border-slate-200 rounded-xl p-6 shadow-lg">
                                    <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                                        <Zap className="w-5 h-5 text-amber-500" />
                                        Acciones rápidas
                                        {!isConnected && (
                                            <span className="text-xs text-rose-600 font-normal ml-2">(Deshabilitado)</span>
                                        )}
                                    </h3>

                                    <div className="space-y-3">
                                        <button
                                            onClick={() => setShowLogsModal(true)}
                                            disabled={!isConnected}
                                            className={`
                                                    w-full bg-gradient-to-r from-white to-amber-50
                                                    border-2 border-slate-200
                                                    rounded-xl p-4 text-left transition-all duration-200
                                                    group shadow-sm
                                                    ${isConnected
                                                    ? 'hover:from-amber-100 hover:to-amber-50 hover:border-amber-300 hover:shadow-md cursor-pointer'
                                                    : 'opacity-50 cursor-not-allowed'
                                                }
                          `}
                                        >
                                            <div className="flex items-center gap-3 mb-2">
                                                <div className={`bg-amber-100 p-2 rounded-lg transition-colors ${isConnected ? 'group-hover:bg-amber-200' : ''
                                                    }`}>
                                                    <FileText className="w-5 h-5 text-amber-600" />
                                                </div>
                                                <h4 className="font-bold text-slate-900">Ver Logs</h4>
                                            </div>
                                            <p className={`text-sm transition-colors ${isConnected
                                                ? 'text-slate-700 group-hover:text-slate-900'
                                                : 'text-slate-500'
                                                }`}>
                                                Revisa los registros del servicio en tiempo real
                                            </p>
                                        </button>

                                        <button
                                            onClick={() => setShowConfigModal(true)}
                                            disabled={!isConnected}
                                            className={`
                w-full bg-gradient-to-r from-white to-blue-50
                border-2 border-slate-200
                rounded-xl p-4 text-left transition-all duration-200
                group shadow-sm
                ${isConnected
                                                    ? 'hover:from-blue-100 hover:to-blue-50 hover:border-blue-300 hover:shadow-md cursor-pointer'
                                                    : 'opacity-50 cursor-not-allowed'
                                                }
            `}
                                        >
                                            <div className="flex items-center gap-3 mb-2">
                                                <div className={`bg-blue-100 p-2 rounded-lg transition-colors ${isConnected ? 'group-hover:bg-blue-200' : ''
                                                    }`}>
                                                    <Settings className="w-5 h-5 text-blue-600" />
                                                </div>
                                                <h4 className="font-bold text-slate-900">Configuración</h4>
                                            </div>
                                            <p className={`text-sm transition-colors ${isConnected
                                                ? 'text-slate-700 group-hover:text-slate-900'
                                                : 'text-slate-500'
                                                }`}>
                                                Ajusta el puerto y otros parámetros
                                            </p>
                                        </button>
                                        <button
                                    onClick={() => setShowDeploymentModal(true)}
                                    disabled={!isConnected}
                                    className={`
        w-full bg-gradient-to-r from-white to-purple-50
        border-2 border-slate-200
        rounded-xl p-4 text-left transition-all duration-200
        group shadow-sm
        ${isConnected
                                            ? 'hover:from-purple-100 hover:to-purple-50 hover:border-purple-300 hover:shadow-md cursor-pointer'
                                            : 'opacity-50 cursor-not-allowed'
                                        }
    `}
                                >
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className={`bg-purple-100 p-2 rounded-lg transition-colors ${isConnected ? 'group-hover:bg-purple-200' : ''
                                            }`}>
                                            <Package className="w-5 h-5 text-purple-600" />
                                        </div>
                                        <h4 className="font-bold text-slate-900">Deployment</h4>
                                    </div>
                                    <p className={`text-sm transition-colors ${isConnected
                                        ? 'text-slate-700 group-hover:text-slate-900'
                                        : 'text-slate-500'
                                        }`}>
                                        Actualizar el servicio con nueva versión
                                    </p>
                                </button>
                                    </div>
                                </div>

                                {/* System Status */}
                                {/* System Status - ACTUALIZADO */}
                                <div className="bg-white/90 backdrop-blur-sm border-2 border-slate-200 rounded-xl p-6 shadow-lg">
                                    <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                                        <Activity className="w-5 h-5 text-emerald-600" />
                                        Estado del sistema
                                    </h3>

                                    <div className="space-y-3">
                                        <div className={`flex items-center justify-between p-3 rounded-xl border-2 ${isConnected
                                            ? 'bg-emerald-50 border-emerald-200'
                                            : 'bg-rose-50 border-rose-200'
                                            }`}>
                                            <span className="text-slate-900 text-sm font-semibold flex items-center gap-2">
                                                <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                                                    }`}></div>
                                                Service Manager API
                                            </span>
                                            <span className={`text-sm font-bold ${isConnected ? 'text-emerald-700' : 'text-rose-700'
                                                }`}>
                                                {isConnected ? 'Online' : 'Offline'}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                                            <span className="text-slate-900 text-sm font-semibold">Auto-refresh</span>
                                            <span className={`text-sm font-bold ${autoRefresh ? 'text-emerald-700' : 'text-slate-600'}`}>
                                                {autoRefresh ? 'Activo' : 'Inactivo'}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                                            <span className="text-slate-900 text-sm font-semibold">Última actualización</span>
                                            <span className="text-cyan-700 text-sm font-mono font-bold">
                                                {lastUpdate.toLocaleTimeString()}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                                            <span className="text-slate-900 text-sm font-semibold">Servicios monitoreados</span>
                                            <span className="text-cyan-700 text-sm font-bold text-lg">
                                                {services.length}
                                            </span>
                                        </div>

                                        {/* Mostrar advertencia cuando está desconectado */}
                                        {!isConnected && (
                                            <div className="mt-4 p-3 bg-rose-100 border-2 border-rose-300 rounded-xl">
                                                <p className="text-xs text-rose-800 font-semibold flex items-center gap-2">
                                                    <AlertCircle className="w-4 h-4" />
                                                    No se puede verificar el estado real de los servicios
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Help Card */}
                                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-6 shadow-lg">
                                    <div className="flex items-start gap-3 mb-3">
                                        <div className="bg-blue-100 p-2 rounded-lg">
                                            <HelpCircle className="w-5 h-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-900 mb-1">¿Necesitas ayuda?</h4>
                                            <p className="text-sm text-slate-700 leading-relaxed">
                                                {services.length > 1
                                                    ? 'Selecciona un servicio de la lista para ver sus detalles y controlarlo.'
                                                    : 'Los cambios en el puerto reiniciarán el servicio automáticamente.'
                                                }
                                            </p>
                                        </div>
                                    </div>
                                </div>

                               
                                

                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modals */}
            {showLogsModal && (
                <LogsModal
                    serviceName={selectedService.serviceInfo.serviceName}
                    onClose={() => setShowLogsModal(false)}
                />
            )}

            {showConfigModal && (
                <ConfigModal
                    service={selectedService}
                    onClose={() => setShowConfigModal(false)}
                />
            )}

            {showConfirmModal && confirmAction && (

                <ConfirmModal
                    action={confirmAction}
                    serviceName={selectedService.serviceInfo.displayName}

                    onConfirm={() => handleServiceAction(confirmAction)}
                    onCancel={() => {
                        setShowConfirmModal(false);
                        setConfirmAction(null);
                    }}
                    isLoading={loading !== null}
                />
            )}

            
            {showDeploymentModal && (
                <DeploymentModal
                    service={selectedService}
                    onClose={() => setShowDeploymentModal(false)}
                />
            )}
        </AppLayout>
    );
}