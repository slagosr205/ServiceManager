// resources/js/Pages/ServiceManager/Partials/ConfigModal.tsx
import { useState } from 'react';
import { X, Settings, Save, AlertTriangle, Info, Zap, Server, CheckCircle } from 'lucide-react';
import { router } from '@inertiajs/react';
import { ManagedService } from '@/types';
import { toast } from 'sonner';

interface ConfigModalProps {
    service: ManagedService;
    onClose: () => void;
}

export default function ConfigModal({ service, onClose }: ConfigModalProps) {
    const [port, setPort] = useState(service.serviceInfo.port);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isPortValid = port >= 1024 && port <= 65535;
    const hasChanges = port !== service.serviceInfo.port;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!isPortValid) {
            setError('El puerto debe estar entre 1024 y 65535');
            return;
        }

        if (!hasChanges) {
            toast.info('No hay cambios para guardar');
            return;
        }

        setLoading(true);
        setError(null);

        router.post(
            '/service-manager/update-port',
            { 
                port,
                serviceName: service.serviceInfo.serviceName 
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Puerto actualizado correctamente. El servicio se está reiniciando...');
                    onClose();
                },
                onError: (errors) => {
                    const errorMessage = Object.values(errors)[0] as string;
                    setError(errorMessage);
                    toast.error(errorMessage);
                },
                onFinish: () => setLoading(false)
            }
        );
    };

    const handleReset = () => {
        setPort(service.serviceInfo.port);
        setError(null);
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl border-2 border-slate-200 max-w-xl w-full animate-in zoom-in duration-200">
                
                {/* Header */}
                <div className="p-6 border-b-2 border-slate-200 bg-gradient-to-r from-blue-50 to-cyan-50">
                    <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4 flex-1">
                            <div className="bg-blue-100 p-3 rounded-xl border-2 border-blue-200">
                                <Settings className="w-6 h-6 text-blue-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-2xl font-bold text-slate-900 mb-1">
                                    Configuración del Servicio
                                </h3>
                                <p className="text-sm text-slate-700 font-medium">
                                    {service.serviceInfo.displayName}
                                </p>
                                <p className="text-xs text-slate-600 font-mono mt-1">
                                    {service.serviceInfo.serviceName}
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={onClose}
                            disabled={loading}
                            className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-white/50 disabled:cursor-not-allowed"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    
                    {/* Current Config Info */}
                    <div className="bg-slate-50 rounded-xl p-4 border-2 border-slate-200">
                        <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                            <Server className="w-4 h-4 text-slate-600" />
                            Configuración actual
                        </h4>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white p-3 rounded-lg border border-slate-200">
                                <div className="text-xs text-slate-600 font-semibold mb-1">Puerto actual</div>
                                <div className="text-lg font-bold text-slate-900 font-mono">
                                    {service.serviceInfo.port}
                                </div>
                            </div>
                            <div className="bg-white p-3 rounded-lg border border-slate-200">
                                <div className="text-xs text-slate-600 font-semibold mb-1">Estado</div>
                                <div className={`text-sm font-bold ${
                                    service.status?.status === 'Running' ? 'text-emerald-600' : 'text-rose-600'
                                }`}>
                                    {service.status?.status || 'Unknown'}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Port Configuration */}
                    <div>
                        <label className="block text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                            <Zap className="w-4 h-4 text-blue-600" />
                            Nuevo Puerto del Servicio
                        </label>
                        
                        <div className="relative">
                            <input
                                type="number"
                                min="1024"
                                max="65535"
                                value={port}
                                onChange={(e) => {
                                    setPort(parseInt(e.target.value) || 0);
                                    setError(null);
                                }}
                                disabled={loading}
                                className={`
                                    w-full px-4 py-4 bg-white border-2 rounded-xl
                                    text-slate-900 text-lg font-bold font-mono
                                    focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500
                                    disabled:bg-slate-100 disabled:cursor-not-allowed
                                    transition-all duration-200
                                    ${error ? 'border-rose-400 bg-rose-50' : 
                                      isPortValid ? 'border-slate-300' : 'border-amber-400 bg-amber-50'}
                                `}
                                placeholder="5000"
                            />
                            
                            {isPortValid && hasChanges && !error && (
                                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                                </div>
                            )}
                        </div>

                        {/* Port Info */}
                        <div className="mt-3 space-y-2">
                            <div className={`text-xs px-3 py-2 rounded-lg border-2 ${
                                isPortValid 
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                    : 'bg-amber-50 border-amber-200 text-amber-700'
                            }`}>
                                <span className="font-bold">
                                    {isPortValid ? '✓ Puerto válido' : '⚠ Puerto fuera del rango permitido'}
                                </span>
                                <span className="ml-2">
                                    (Rango: 1024 - 65535)
                                </span>
                            </div>

                            {hasChanges && (
                                <div className="text-xs px-3 py-2 rounded-lg border-2 bg-blue-50 border-blue-200 text-blue-700">
                                    <span className="font-bold">ℹ Cambio detectado:</span>
                                    <span className="ml-2">
                                        {service.serviceInfo.port} → {port}
                                    </span>
                                </div>
                            )}
                        </div>

                        {error && (
                            <div className="mt-3 p-3 bg-rose-50 border-2 border-rose-200 rounded-xl">
                                <p className="text-sm text-rose-700 font-medium flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4" />
                                    {error}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Warning about restart */}
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-bold text-slate-900 mb-1">
                                    El servicio se reiniciará automáticamente
                                </p>
                                <ul className="text-xs text-slate-700 space-y-1">
                                    <li className="flex items-start gap-2">
                                        <span className="text-amber-600 font-bold">•</span>
                                        <span>El servicio se detendrá momentáneamente</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-amber-600 font-bold">•</span>
                                        <span>Se aplicará la nueva configuración</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-amber-600 font-bold">•</span>
                                        <span>El servicio se iniciará con el nuevo puerto</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-amber-600 font-bold">•</span>
                                        <span>Este proceso puede tardar 10-20 segundos</span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Additional Info */}
                    <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-bold text-slate-900 mb-1">
                                    Puertos comúnmente utilizados:
                                </p>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {[5000, 5001, 8080, 8081, 3000, 4000].map((suggestedPort) => (
                                        <button
                                            key={suggestedPort}
                                            type="button"
                                            onClick={() => {
                                                setPort(suggestedPort);
                                                setError(null);
                                            }}
                                            disabled={loading}
                                            className={`
                                                px-3 py-1.5 rounded-lg border-2 text-xs font-bold transition-all
                                                ${port === suggestedPort
                                                    ? 'bg-blue-600 text-white border-blue-600'
                                                    : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:bg-blue-50'
                                                }
                                                disabled:opacity-50 disabled:cursor-not-allowed
                                            `}
                                        >
                                            {suggestedPort}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t-2 border-slate-200">
                        {hasChanges && (
                            <button
                                type="button"
                                onClick={handleReset}
                                disabled={loading}
                                className="
                                    px-6 py-3 bg-slate-100 hover:bg-slate-200
                                    border-2 border-slate-300
                                    text-slate-700 font-bold rounded-xl transition-all
                                    disabled:opacity-50 disabled:cursor-not-allowed
                                "
                            >
                                Restablecer
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="
                                flex-1 px-6 py-3 bg-white hover:bg-slate-50
                                border-2 border-slate-300 hover:border-slate-400
                                disabled:bg-slate-100 disabled:cursor-not-allowed
                                text-slate-700 font-bold rounded-xl transition-all
                            "
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            disabled={loading || !isPortValid || !hasChanges}
                            className="
                                flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-600 
                                hover:from-blue-600 hover:to-cyan-700
                                disabled:from-slate-300 disabled:to-slate-400
                                text-white font-bold rounded-xl transition-all duration-200
                                shadow-lg shadow-blue-500/30 hover:shadow-xl hover:scale-105
                                disabled:cursor-not-allowed disabled:hover:scale-100 disabled:shadow-none
                                flex items-center justify-center gap-2
                            "
                        >
                            {loading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>Guardando...</span>
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5" />
                                    <span>Guardar y Reiniciar</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>

                {/* Footer */}
                <div className="px-6 py-3 bg-slate-100 rounded-b-2xl border-t-2 border-slate-200">
                    <p className="text-xs text-slate-600 text-center">
                        💡 Consejo: Asegúrate de que el nuevo puerto no esté siendo usado por otra aplicación
                    </p>
                </div>
            </div>
        </div>
    );
}