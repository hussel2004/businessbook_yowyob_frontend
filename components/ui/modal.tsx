'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils/cn';

const modalVariants = cva(
    'relative bg-background rounded-xl shadow-xl border max-h-[85vh] overflow-auto',
    {
        variants: {
            size: {
                sm: 'w-full max-w-sm',
                default: 'w-full max-w-lg',
                lg: 'w-full max-w-2xl',
                xl: 'w-full max-w-4xl',
                full: 'w-full max-w-[95vw] h-[90vh]',
            },
        },
        defaultVariants: {
            size: 'default',
        },
    }
);

interface ModalContextValue {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    titleId: string;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

/** Fenêtres ouvertes, la dernière au-dessus : elle seule répond au clavier. */
const openPanels: object[] = [];

const ModalContext = React.createContext<ModalContextValue | null>(null);

const useModal = () => {
    const context = React.useContext(ModalContext);
    if (!context) {
        throw new Error('Modal components must be wrapped in <Modal />');
    }
    return context;
};

export interface ModalProps extends VariantProps<typeof modalVariants> {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children: React.ReactNode;
}

const Modal = ({ open = false, onOpenChange, size, children }: ModalProps) => {
    const [internalOpen, setInternalOpen] = React.useState(open);

    const isControlled = onOpenChange !== undefined;
    const isOpen = isControlled ? open : internalOpen;
    const setIsOpen = isControlled ? onOpenChange : setInternalOpen;
    const panelRef = React.useRef<HTMLDivElement>(null);
    const titleId = React.useId();
    // Beaucoup d'appelants passent une nouvelle fonction à chaque rendu : l'effet ne doit pas en dépendre
    const closeRef = React.useRef(setIsOpen);
    closeRef.current = setIsOpen;

    React.useEffect(() => {
        if (!isOpen) return;
        const previous = document.activeElement as HTMLElement | null;
        const panel = panelRef.current;
        if (panel && !panel.contains(previous)) panel.focus();
        const me = {};
        openPanels.push(me);

        // Le clavier reste dans la fenêtre tant qu'elle est ouverte
        const handleKey = (e: KeyboardEvent) => {
            if (!panel || openPanels[openPanels.length - 1] !== me) return;
            if (e.key === 'Escape') closeRef.current(false);
            if (e.key !== 'Tab') return;
            const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
            const first = items[0], last = items[items.length - 1];
            if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
                e.preventDefault();
                last?.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first?.focus();
            }
        };
        document.addEventListener('keydown', handleKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', handleKey);
            openPanels.splice(openPanels.indexOf(me), 1);
            if (openPanels.length === 0) document.body.style.overflow = 'unset';
            previous?.focus?.();
        };
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <ModalContext.Provider value={{ open: isOpen, onOpenChange: setIsOpen, titleId }}>
            {/* Backdrop */}
            <div
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm animate-in fade-in-0 duration-200"
                onClick={() => setIsOpen(false)}
            />
            {/* Content container */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                    ref={panelRef}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={titleId}
                    tabIndex={-1}
                    className={cn(
                        modalVariants({ size }),
                        'focus:outline-none focus-visible:ring-0',
                        'animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-4 duration-200'
                    )}
                    onClick={(e) => e.stopPropagation()}
                >
                    {children}
                </div>
            </div>
        </ModalContext.Provider>
    );
};
Modal.displayName = 'Modal';

const ModalHeader = React.forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
    const { onOpenChange } = useModal();
    const t = useTranslations('common');

    return (
        <div
            ref={ref}
            className={cn(
                'flex items-center justify-between p-6 border-b',
                className
            )}
            {...props}
        >
            <div>{children}</div>
            <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="ml-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            >
                <X className="h-5 w-5" aria-hidden />
                <span className="sr-only">{t('close')}</span>
            </button>
        </div>
    );
});
ModalHeader.displayName = 'ModalHeader';

const ModalTitle = React.forwardRef<
    HTMLHeadingElement,
    React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
    <h2
        ref={ref}
        id={useModal().titleId}
        className={cn('text-lg font-semibold', className)}
        {...props}
    />
));
ModalTitle.displayName = 'ModalTitle';

const ModalDescription = React.forwardRef<
    HTMLParagraphElement,
    React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
    <p
        ref={ref}
        className={cn('text-sm text-muted-foreground', className)}
        {...props}
    />
));
ModalDescription.displayName = 'ModalDescription';

const ModalBody = React.forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
    <div
        ref={ref}
        className={cn('p-6', className)}
        {...props}
    />
));
ModalBody.displayName = 'ModalBody';

const ModalFooter = React.forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
    <div
        ref={ref}
        className={cn(
            'flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 p-6 border-t bg-muted/30',
            className
        )}
        {...props}
    />
));
ModalFooter.displayName = 'ModalFooter';

export { Modal, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter, modalVariants };
