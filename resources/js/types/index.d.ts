import { InertiaLinkProps } from '@inertiajs/react';
import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    sidebarOpen: boolean;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

// resources/js/types/index.d.ts
export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at: string;
}

export interface ServiceStatus {
    name: string;
    displayName: string;
    status: 'Running' | 'Stopped' | 'Starting' | 'Stopping' | 'Paused';
    startType?: string;
    canStop: boolean;
    canPauseAndContinue: boolean;
    processId?: number;
    exitCode?: string;
}

export interface ServiceInfo {
    serviceName: string;
    displayName: string;
    configPath: string;
    logPath: string;
    executablePath: string;
    port: number;
}

export interface ManagedService {
    serviceInfo: ServiceInfo;
    status: ServiceStatus | null;
    isConfigured: boolean;
    error?: string;
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & {
    auth: {
        user: User;
    };
};

export interface ServiceManagerProps extends PageProps {
    services: ManagedService[];
    serviceManagerUrl: string;
    error?: string;
}


interface BackupInfo {
    backupId: string;
    serviceName: string;
    backupPath: string;
    createdAt: string;
    sizeInBytes: number;
    createdBy: string;
}

interface DeploymentResult {
    success: boolean;
    message: string;
    steps: string[];
    backupId?: string;
}

interface DeploymentStep {
    message: string;
    status: 'pending' | 'running' | 'success' | 'error';
    timestamp: Date;
}
