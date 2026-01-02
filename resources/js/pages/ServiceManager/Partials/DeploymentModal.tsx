// resources/js/Pages/ServiceManager/Partials/DeploymentModal.tsx
import { useState, useCallback, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { 
    X, 
    Upload, 
    File, 
    CheckCircle, 
    XCircle, 
    Loader2,
    AlertTriangle,
    Package,
    Clock,
    History,
    RotateCcw,
    Info
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import type { ManagedService, BackupInfo } from '@/types';

interface DeploymentModalProps {
    service: ManagedService;
    onClose: () => void;
}

export default function DeploymentModal({ service, onClose }: DeploymentModalProps) {
    const [file, setFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [deploymentSteps, setDeploymentSteps] = useState<string[]>([]);
    const [currentStep, setCurrentStep] = useState(0);
    const [backups, setBackups] = useState<BackupInfo[]>([]);
    const [loadingBackups, setLoadingBackups] = useState(false);
    const [activeTab, setActiveTab] = useState<'upload' | 'backups'>('upload');

    // Bloquear scroll
    useEffect(() => {
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, []);

    // Cargar backups
    useEffect(() => {
        if (activeTab === 'backups') {
            loadBackups();
        }
    }, [activeTab]);

    const loadBackups = async () => {
        setLoadingBackups(true);
        try {
            const response = await axios.get('/deployment/backups', {
                params: { serviceName: service.serviceInfo.serviceName }
            });

            if (response.data.success) {
                setBackups(response.data.data);
            }
        } catch (error: any) {
            toast.error('Error al cargar backups: ' + (error.response?.data?.message || error.message));
        } finally {
            setLoadingBackups(false);
        }
    };

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile && droppedFile.name.endsWith('.zip')) {
            setFile(droppedFile);
        } else {
            toast.error('Solo se permiten archivos ZIP');
        }
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            if (selectedFile.name.endsWith('.zip')) {
                setFile(selectedFile);
            } else {
                toast.error('Solo se permiten archivos ZIP');
            }
        }
    };

    const handleDeploy = async () => {
        if (!file) {
            toast.error('Selecciona un archivo ZIP');
            return;
        }

        setUploading(true);
        setDeploymentSteps([]);
        setCurrentStep(0);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('serviceName', service.serviceInfo.serviceName);

        try {
            toast.loading('Subiendo archivo y desplegando...', { id: 'deployment' });

            const response = await axios.post('deployment/deploy', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 300000, // 5 minutos
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round(
                        (progressEvent.loaded * 100) / (progressEvent.total || 1)
                    );
                    if (percentCompleted < 100) {
                        toast.loading(`Subiendo archivo: ${percentCompleted}%`, { id: 'deployment' });
                    } else {
                        toast.loading('Procesando deployment...', { id: 'deployment' });
                    }
                },
            });

            if (response.data.success) {
                setDeploymentSteps(response.data.data.steps || []);
                toast.success('Deployment completado exitosamente!', { id: 'deployment' });
                
                setTimeout(() => {
                    onClose();
                    window.location.reload();
                }, 3000);
            } else {
                setDeploymentSteps(response.data.steps || []);
                toast.error(response.data.message, { id: 'deployment' });
            }
        } catch (error: any) {
            console.error('Error en deployment:', error);
            const errorMessage = error.response?.data?.message || error.message || 'Error desconocido';
            const steps = error.response?.data?.steps || [];
            setDeploymentSteps(steps);
            toast.error('Error en deployment: ' + errorMessage, { id: 'deployment' });
        } finally {
            setUploading(false);
        }
    };

    const handleRollback = async (backupId: string) => {
        if (!confirm('¿Estás seguro de hacer rollback a este backup? El servicio se reiniciará.')) {
            return;
        }

        try {
            toast.loading('Ejecutando rollback...', { id: 'rollback' });

            const response = await axios.post('/deployment/rollback', {
                serviceName: service.serviceInfo.serviceName,
                backupId
            });

            if (response.data.success) {
                setDeploymentSteps(response.data.steps || []);
                toast.success('Rollback completado exitosamente!', { id: 'rollback' });
                
                setTimeout(() => {
                    onClose();
                    window.location.reload();
                }, 3000);
            } else {
                toast.error(response.data.message, { id: 'rollback' });
            }
        } catch (error: any) {
            toast.error('Error en rollback: ' + (error.response?.data?.message || error.message), { id: 'rollback' });
        }
    };

    const handleCreateBackup = async () => {
        try {
            toast.loading('Creando backup...', { id: 'backup' });

            const response = await axios.post('/deployment/backup', {
                serviceName: service.serviceInfo.serviceName
            });

            if (response.data.success) {
                toast.success('Backup creado exitosamente!', { id: 'backup' });
                loadBackups();
            } else {
                toast.error('Error al crear backup', { id: 'backup' });
            }
        } catch (error: any) {
            toast.error('Error: ' + (error.response?.data?.message || error.message), { id: 'backup' });
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('es-HN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 overflow-y-auto">
            <div className="min-h-screen px-4 py-8 flex items-center justify-center">
                <div 
                    className="bg-white rounded-2xl shadow-2xl border-2 border-slate-200 max-w-4xl w-full animate-in zoom-in duration-200"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="p-6 border-b-2 border-slate-200 bg-gradient-to-r from-blue-50 to-cyan-50">
                        <div className="flex items-start justify-between">
                            <div className="flex items-start gap-4 flex-1">
                                <div className="bg-blue-100 p-3 rounded-xl border-2 border-blue-200">
                                    <Package className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-2xl font-bold text-slate-900 mb-1">
                                        Deployment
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
                                disabled={uploading}
                                className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-white/50 disabled:cursor-not-allowed"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="border-b-2 border-slate-200 bg-slate-50">
                        <div className="flex gap-2 px-6">
                            <button
                                onClick={() => setActiveTab('upload')}
                                className={`
                                    px-6 py-3 font-bold text-sm transition-all relative
                                    ${activeTab === 'upload'
                                        ? 'text-blue-600'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }
                                `}
                            >
                                <div className="flex items-center gap-2">
                                    <Upload className="w-4 h-4" />
                                    Subir Nueva Versión
                                </div>
                                {activeTab === 'upload' && (
                                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t"></div>
                                )}
                            </button>

                            <button
                                onClick={() => setActiveTab('backups')}
                                className={`
                                    px-6 py-3 font-bold text-sm transition-all relative
                                    ${activeTab === 'backups'
                                        ? 'text-blue-600'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }
                                `}
                            >
                                <div className="flex items-center gap-2">
                                    <History className="w-4 h-4" />
                                    Backups ({backups.length})
                                </div>
                                {activeTab === 'backups' && (
                                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t"></div>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {activeTab === 'upload' ? (
                            <>
                                {/* Upload Area */}
                                <div className="mb-6">
                                    <label className="block text-sm font-bold text-slate-900 mb-3">
                                        Archivo ZIP de Deployment
                                    </label>

                                    <div
                                        onDragOver={handleDragOver}
                                        onDragLeave={handleDragLeave}
                                        onDrop={handleDrop}
                                        className={`
                                            border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer
                                            ${isDragging
                                                ? 'border-blue-500 bg-blue-50'
                                                : file
                                                ? 'border-green-500 bg-green-50'
                                                : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50'
                                            }
                                        `}
                                        onClick={() => document.getElementById('fileInput')?.click()}
                                    >
                                        <input
                                            id="fileInput"
                                            type="file"
                                            accept=".zip"
                                            onChange={handleFileSelect}
                                            className="hidden"
                                            disabled={uploading}
                                        />

                                        {file ? (
                                            <div className="flex items-center justify-center gap-3">
                                                <File className="w-12 h-12 text-green-600" />
                                                <div className="text-left">
                                                    <p className="font-bold text-slate-900">{file.name}</p>
                                                    <p className="text-sm text-slate-600">{formatBytes(file.size)}</p>
                                                </div>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setFile(null);
                                                    }}
                                                    className="ml-4 p-2 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg transition-colors"
                                                    disabled={uploading}
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <Upload className="w-16 h-16 mx-auto mb-4 text-slate-400" />
                                                <p className="text-slate-700 font-semibold mb-2">
                                                    Arrastra tu archivo ZIP aquí
                                                </p>
                                                <p className="text-sm text-slate-500">
                                                    o haz click para seleccionar
                                                </p>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Warning */}
                                <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4 mb-6">
                                    <div className="flex items-start gap-3">
                                        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-bold text-slate-900 mb-1">
                                                Importante antes de desplegar:
                                            </p>
                                            <ul className="text-sm text-slate-700 space-y-1">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-amber-600 font-bold">•</span>
                                                    <span>El servicio se detendrá automáticamente</span>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-amber-600 font-bold">•</span>
                                                    <span>Se creará un backup automático antes de continuar</span>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-amber-600 font-bold">•</span>
                                                    <span>El archivo ZIP debe contener todos los archivos del servicio</span>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-amber-600 font-bold">•</span>
                                                    <span>El proceso puede tardar varios minutos</span>
                                                </li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>

                                {/* Deployment Steps */}
                                {deploymentSteps.length > 0 && (
                                    <div className="bg-slate-50 rounded-xl p-4 mb-6 border-2 border-slate-200">
                                        <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                                            <Info className="w-4 h-4 text-blue-600" />
                                            Progreso del Deployment
                                        </h4>
                                        <div className="space-y-2 max-h-60 overflow-y-auto">
                                            {deploymentSteps.map((step, index) => (
                                                <div 
                                                    key={index}
                                                    className="flex items-start gap-2 text-sm p-2 bg-white rounded-lg border border-slate-200"
                                                >
                                                    {step.startsWith('✓') ? (
                                                        <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                                                    ) : step.startsWith('✗') ? (
                                                        <XCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                                                    ) : step.startsWith('⚠') ? (
                                                        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                                    ) : (
                                                        <Clock className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                                                    )}
                                                    <span className="text-slate-700">{step}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={onClose}
                                        disabled={uploading}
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
                                        onClick={handleDeploy}
                                        disabled={!file || uploading}
                                        className="
                                            flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-600
                                            hover:from-blue-600 hover:to-cyan-700
                                            disabled:from-slate-300 disabled:to-slate-400
                                            text-white font-bold rounded-xl transition-all
                                            shadow-lg shadow-blue-500/30 hover:shadow-xl hover:scale-105
                                            disabled:cursor-not-allowed disabled:hover:scale-100 disabled:shadow-none
                                            flex items-center justify-center gap-2
                                        "
                                    >
                                        {uploading ? (
                                            <>
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                <span>Desplegando...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Upload className="w-5 h-5" />
                                                <span>Desplegar Ahora</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                {/* Backups Tab */}
                                <div className="mb-4 flex items-center justify-between">
                                    <p className="text-sm text-slate-600">
                                        Backups disponibles para restaurar
                                    </p>
                                    <button
                                        onClick={handleCreateBackup}
                                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors flex items-center gap-2 text-sm"
                                    >
                                        <Package className="w-4 h-4" />
                                        Crear Backup Manual
                                    </button>
                                </div>

                                {loadingBackups ? (
                                    <div className="text-center py-12">
                                        <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
                                        <p className="text-slate-600">Cargando backups...</p>
                                    </div>
                                ) : backups.length === 0 ? (
                                    <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-slate-200">
                                        <History className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                                        <p className="text-slate-600 font-semibold mb-2">No hay backups disponibles</p>
                                        <p className="text-sm text-slate-500">Los backups se crean automáticamente durante deployments</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3 max-h-96 overflow-y-auto">
                                        {backups.map((backup) => (
                                            <div 
                                                key={backup.backupId}
                                                className="bg-white border-2 border-slate-200 rounded-xl p-4 hover:border-blue-300 transition-all"
                                            >
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-3 mb-2">
                                                            <Package className="w-5 h-5 text-blue-600" />
                                                            <h4 className="font-bold text-slate-900">
                                                                {backup.backupId}
                                                            </h4>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-3 text-sm">
                                                            <div>
                                                                <span className="text-slate-600">Fecha:</span>
                                                                <span className="ml-2 text-slate-900 font-medium">
                                                                    {formatDate(backup.createdAt)}
                                                                </span>
                                                            </div>
                                                            <div>
                                                                <span className="text-slate-600">Tamaño:</span>
                                                                <span className="ml-2 text-slate-900 font-medium">
                                                                    {formatBytes(backup.sizeInBytes)}
                                                                </span>
                                                            </div>
                                                            <div className="col-span-2">
                                                                <span className="text-slate-600">Creado por:</span>
                                                                <span className="ml-2 text-slate-900 font-medium">
                                                                    {backup.createdBy}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <button
                                                        onClick={() => handleRollback(backup.backupId)}
                                                        className="
                                                            ml-4 px-4 py-2 bg-amber-600 hover:bg-amber-700
                                                            text-white font-semibold rounded-lg
                                                            transition-all flex items-center gap-2
                                                        "
                                                    >
                                                        <RotateCcw className="w-4 h-4" />
                                                        Restaurar
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-3 bg-slate-100 rounded-b-2xl border-t-2 border-slate-200">
                        <p className="text-xs text-slate-600 text-center">
                            💡 Consejo: Siempre prueba el deployment en un ambiente de desarrollo primero
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}