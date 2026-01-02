// resources/js/Pages/ServiceManager/Partials/LogsModal.tsx
import { useState, useEffect } from 'react';
import { X, RefreshCw, Download, Terminal } from 'lucide-react';
import axios from 'axios';

interface LogsModalProps {
    serviceName: string;
    onClose: () => void;
}

export default function LogsModal({ serviceName, onClose }: LogsModalProps) {
    const [logs, setLogs] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [lines, setLines] = useState(100);
    const [autoScroll, setAutoScroll] = useState(true);

    const loadLogs = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`/service-manager/api/logs?lines=${lines}`);
            if (response.data.success) {
                setLogs(response.data.data || []);
            }
        } catch (error) {
            console.error('Error al cargar logs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLogs();
        const interval = setInterval(loadLogs, 5000);
        return () => clearInterval(interval);
    }, [lines]);

    useEffect(() => {
        if (autoScroll) {
            const container = document.getElementById('logs-container');
            if (container) {
                container.scrollTop = container.scrollHeight;
            }
        }
    }, [logs, autoScroll]);

    const downloadLogs = () => {
        const blob = new Blob([logs.join('\n')], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${serviceName}-logs-${new Date().toISOString()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-700 max-w-6xl w-full max-h-[90vh] flex flex-col">
                
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="bg-yellow-500/10 p-2 rounded-lg">
                            <Terminal className="w-6 h-6 text-yellow-400" />
                        </div>
                        <div>
                            <h3 className="text-xl font-semibold text-white">Logs del Servicio</h3>
                            <p className="text-sm text-slate-400">{serviceName}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <select
                            value={lines}
                            onChange={(e) => setLines(parseInt(e.target.value))}
                            className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 text-sm"
                        >
                            <option value="50">50 líneas</option>
                            <option value="100">100 líneas</option>
                            <option value="200">200 líneas</option>
                            <option value="500">500 líneas</option>
                        </select>

                        <button
                            onClick={() => setAutoScroll(!autoScroll)}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                                autoScroll
                                    ? 'bg-green-500/20 text-green-400 border border-green-500/50'
                                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                        >
                            Auto-scroll
                        </button>

                        <button
                            onClick={loadLogs}
                            disabled={loading}
                            className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                        >
                            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                        </button>

                        <button
                            onClick={downloadLogs}
                            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors"
                        >
                            <Download className="w-5 h-5" />
                        </button>

                        <button
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-white transition-colors"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                {/* Logs Content */}
                <div 
                    id="logs-container"
                    className="flex-1 overflow-auto p-6 bg-black/50 font-mono text-sm"
                >
                    {logs.length > 0 ? (
                        <div className="space-y-1">
                            {logs.map((log, index) => (
                                <div
                                    key={index}
                                    className="text-green-400 hover:bg-green-500/10 px-2 py-1 rounded"
                                >
                                    <span className="text-slate-600 mr-3">{String(index + 1).padStart(4, '0')}</span>
                                    {log}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center text-slate-500 py-12">
                            No hay logs disponibles
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-slate-800 bg-slate-900/50">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{logs.length} líneas cargadas</span>
                        <span>Actualización automática cada 5 segundos</span>
                    </div>
                </div>
            </div>
        </div>
    );
}