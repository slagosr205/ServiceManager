// resources/js/Pages/ServiceManager/Partials/ConfirmModal.tsx
import { useEffect } from 'react';
import { AlertTriangle, Play, Square, RotateCw, X, Info } from 'lucide-react';
import { JSX } from 'react';

interface ConfirmModalProps {
    action: 'start' | 'stop' | 'restart';
    serviceName: string;
    onConfirm: () => void;
    onCancel: () => void;
    isLoading: boolean;
}

export default function ConfirmModal({ 
    action, 
    serviceName, 
    onConfirm, 
    onCancel,
    isLoading 
}: ConfirmModalProps) {
    type ColorKey = 'green' | 'red' | 'blue';

    // Bloquear scroll - versión más simple y compatible con DevTools
    useEffect(() => {
        // Prevenir scroll
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        // Cleanup
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, []);

    // Cerrar con ESC
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isLoading) {
                onCancel();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isLoading, onCancel]);
  
    const actionConfig: {
        start: {
            icon: JSX.Element;
            title: string;
            message: string;
            color: ColorKey;
            buttonText: string;
            details: string[];
        };
        stop: {
            icon: JSX.Element;
            title: string;
            message: string;
            color: ColorKey;
            buttonText: string;
            details: string[];
        };
        restart: {
            icon: JSX.Element;
            title: string;
            message: string;
            color: ColorKey;
            buttonText: string;
            details: string[];
        };
    } = {
        start: {
            icon: <Play className="w-6 h-6" />,
            title: '¿Iniciar servicio?',
            message: `Estás a punto de iniciar el servicio "${serviceName}". Esta acción puede tardar unos segundos.`,
            color: 'green',
            buttonText: 'Sí, iniciar servicio',
            details: [
                'El servicio comenzará a procesar solicitudes',
                'Puede tardar entre 5-10 segundos',
                'El puerto será ocupado por el servicio'
            ]
        },
        stop: {
            icon: <Square className="w-6 h-6" />,
            title: '¿Detener servicio?',
            message: `Estás a punto de detener el servicio "${serviceName}". Esto puede afectar a los usuarios conectados.`,
            color: 'red',
            buttonText: 'Sí, detener servicio',
            details: [
                'Las conexiones activas se cerrarán',
                'El servicio dejará de responder solicitudes',
                'Puede tomar unos segundos en detenerse'
            ]
        },
        restart: {
            icon: <RotateCw className="w-6 h-6" />,
            title: '¿Reiniciar servicio?',
            message: `Estás a punto de reiniciar el servicio "${serviceName}". Habrá una breve interrupción.`,
            color: 'blue',
            buttonText: 'Sí, reiniciar servicio',
            details: [
                'El servicio se detendrá primero',
                'Luego se iniciará automáticamente',
                'Puede tardar entre 10-20 segundos'
            ]
        }
    };

    const config = actionConfig[action];
    
    const colorClasses = {
        green: {
            gradient: 'from-emerald-500 to-green-600',
            hover: 'hover:from-emerald-600 hover:to-green-700',
            icon: 'bg-emerald-100',
            iconText: 'text-emerald-600',
            border: 'border-emerald-200',
            bg: 'bg-emerald-50',
            shadow: 'shadow-emerald-500/30'
        },
        red: {
            gradient: 'from-rose-500 to-red-600',
            hover: 'hover:from-rose-600 hover:to-red-700',
            icon: 'bg-rose-100',
            iconText: 'text-rose-600',
            border: 'border-rose-200',
            bg: 'bg-rose-50',
            shadow: 'shadow-rose-500/30'
        },
        blue: {
            gradient: 'from-blue-500 to-cyan-600',
            hover: 'hover:from-blue-600 hover:to-cyan-700',
            icon: 'bg-blue-100',
            iconText: 'text-blue-600',
            border: 'border-blue-200',
            bg: 'bg-blue-50',
            shadow: 'shadow-blue-500/30'
        }
    };

    const colors = colorClasses[config.color];

    return (
        <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 overflow-y-auto"
            onClick={(e) => {
                if (e.target === e.currentTarget && !isLoading) {
                    onCancel();
                }
            }}
        >
            <div className="min-h-screen px-4 py-8 flex items-center justify-center">
                <div 
                    className="bg-white rounded-2xl shadow-2xl border-2 border-slate-200 max-w-lg w-full animate-in zoom-in duration-200"
                    onClick={(e) => e.stopPropagation()}
                >
                    
                    {/* Header */}
                    <div className="p-6 border-b-2 border-slate-200">
                        <div className="flex items-start gap-4">
                            <div className={`${colors.icon} p-3 rounded-xl border-2 ${colors.border}`}>
                                <div className={colors.iconText}>
                                    {config.icon}
                                </div>
                            </div>
                            <div className="flex-1">
                                <h3 className="text-2xl font-bold text-slate-900 mb-2">
                                    {config.title}
                                </h3>
                                <p className="text-slate-700 text-sm leading-relaxed">
                                    {config.message}
                                </p>
                            </div>
                            <button
                                onClick={onCancel}
                                disabled={isLoading}
                                className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-100 disabled:cursor-not-allowed"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Details */}
                    <div className={`p-6 ${colors.bg} border-b-2 ${colors.border}`}>
                        <div className="flex items-start gap-3 mb-3">
                            <Info className={`w-5 h-5 ${colors.iconText} flex-shrink-0 mt-0.5`} />
                            <div>
                                <p className="text-sm font-bold text-slate-900 mb-2">
                                    Qué sucederá:
                                </p>
                                <ul className="space-y-1.5">
                                    {config.details.map((detail, index) => (
                                        <li key={index} className="text-sm text-slate-700 flex items-start gap-2">
                                            <span className={`${colors.iconText} font-bold mt-0.5`}>•</span>
                                            <span>{detail}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Warning */}
                    <div className="p-6 bg-amber-50 border-b-2 border-amber-200">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-slate-800 leading-relaxed">
                                <span className="font-bold text-slate-900">Importante:</span> Esta acción se ejecutará inmediatamente. 
                                {action === 'stop' && ' Los usuarios conectados pueden perder sus sesiones.'}
                                {action === 'restart' && ' Habrá una breve interrupción en el servicio.'}
                                {action === 'start' && ' Asegúrate de que el puerto esté disponible.'}
                            </p>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="p-6 flex gap-3 bg-slate-50">
                        <button
                            onClick={onCancel}
                            disabled={isLoading}
                            className="
                                flex-1 px-6 py-3 bg-white hover:bg-slate-100
                                border-2 border-slate-300 hover:border-slate-400
                                disabled:bg-slate-100 disabled:cursor-not-allowed disabled:border-slate-200
                                text-slate-700 font-bold rounded-xl transition-all duration-200
                                shadow-sm hover:shadow-md
                            "
                        >
                            Cancelar
                        </button>

                        <button
                            onClick={onConfirm}
                            disabled={isLoading}
                            className={`
                                flex-1 px-6 py-3 bg-gradient-to-r ${colors.gradient} ${colors.hover}
                                disabled:from-slate-300 disabled:to-slate-400
                                text-white font-bold rounded-xl transition-all duration-200
                                shadow-lg ${colors.shadow} hover:shadow-xl hover:scale-105
                                disabled:cursor-not-allowed disabled:hover:scale-100 disabled:shadow-none
                            `}
                        >
                            {isLoading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    Procesando...
                                </span>
                            ) : (
                                config.buttonText
                            )}
                        </button>
                    </div>

                    {/* Footer info */}
                    <div className="px-6 py-3 bg-slate-100 rounded-b-2xl border-t-2 border-slate-200">
                        <p className="text-xs text-slate-600 text-center">
                            💡 Consejo: Puedes verificar el estado del servicio en tiempo real después de la acción
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}