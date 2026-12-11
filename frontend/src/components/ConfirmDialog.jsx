import {useEffect, useId, useRef} from 'react';
import {createPortal} from 'react-dom';
import {AlertTriangle, Info} from 'lucide-react';

const FOCUSABLE =
    'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible confirmation dialog used before adding, updating or deleting
 * patient records.
 *
 * - variant "primary" (add / update) focuses the confirm button.
 * - variant "danger" (delete) focuses Cancel, so a stray Enter cannot delete.
 * - Esc and backdrop click cancel (ignored while `loading` is true).
 * - Tab is trapped inside the dialog; focus returns to the trigger on close.
 *
 * `details` is an array of { label, value } rows shown in a summary box.
 */
export default function ConfirmDialog({
                                          open,
                                          title,
                                          message,
                                          details = [],
                                          confirmLabel = 'Confirm',
                                          cancelLabel = 'Cancel',
                                          loadingLabel = 'Working...',
                                          variant = 'primary',
                                          loading = false,
                                          onConfirm,
                                          onCancel,
                                      }) {
    const titleId = useId();
    const descId = useId();
    const dialogRef = useRef(null);
    const cancelRef = useRef(null);
    const confirmRef = useRef(null);

    // Latest props for the document-level key handler without re-subscribing it
    const onCancelRef = useRef(onCancel);
    const loadingRef = useRef(loading);
    useEffect(() => {
        onCancelRef.current = onCancel;
        loadingRef.current = loading;
    });

    useEffect(() => {
        if (!open) return undefined;

        const previouslyFocused = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        (variant === 'danger' ? cancelRef : confirmRef).current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                if (!loadingRef.current) onCancelRef.current?.();
                return;
            }

            // Holding Enter must never auto-repeat a click on the focused button
            if (event.key === 'Enter' && event.repeat) {
                event.preventDefault();
                return;
            }

            if (event.key !== 'Tab') return;

            const dialog = dialogRef.current;
            if (!dialog) return;

            const focusable = Array.from(dialog.querySelectorAll(FOCUSABLE));
            if (focusable.length === 0) {
                event.preventDefault();
                dialog.focus();
                return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const active = document.activeElement;

            if (!dialog.contains(active)) {
                event.preventDefault();
                first.focus();
            } else if (event.shiftKey && (active === first || active === dialog)) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && active === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
            if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
        };
    }, [open, variant]);

    if (!open) return null;

    const Icon = variant === 'danger' ? AlertTriangle : Info;

    const handleBackdropMouseDown = (event) => {
        // Only a press that starts on the backdrop itself closes the dialog
        if (event.target === event.currentTarget && !loading) onCancel?.();
    };

    return createPortal(
        <div className="dialog-backdrop" onMouseDown={handleBackdropMouseDown}>
            <div
                ref={dialogRef}
                className="dialog"
                role={variant === 'danger' ? 'alertdialog' : 'dialog'}
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descId}
                tabIndex={-1}
            >
                <div className="dialog-header">
                    <div className={`dialog-icon ${variant}`}>
                        <Icon size={19} aria-hidden="true"/>
                    </div>
                    <div className="dialog-copy">
                        <h2 id={titleId} className="dialog-title">
                            {title}
                        </h2>
                        <p id={descId} className="dialog-message">
                            {message}
                        </p>
                    </div>
                </div>

                {details.length > 0 && (
                    <dl className="dialog-details">
                        {details.map(({label, value}) => (
                            <div key={label} className="dialog-detail-row">
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                )}

                <div className="dialog-actions">
                    <button
                        ref={cancelRef}
                        type="button"
                        className="button button-outline"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        {cancelLabel}
                    </button>
                    <button
                        ref={confirmRef}
                        type="button"
                        className={`button${variant === 'danger' ? ' button-danger' : ''}`}
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? loadingLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}