// Basit bir cn (classname) birleştirici
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export default function Button({ children, variant = 'primary', className, ...props }) {
    const variants = {
        primary: 'bg-primary text-white hover:bg-blue-700',
        secondary: 'bg-secondary text-white hover:bg-slate-600',
        danger: 'bg-danger text-white hover:bg-red-600',
        success: 'bg-success text-white hover:bg-green-600',
        outline: 'border-2 border-primary text-primary hover:bg-blue-50'
    };

    return (
        <button
            className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                variants[variant],
                className
            )}
            {...props}
        >
            {children}
        </button>
    );
}
