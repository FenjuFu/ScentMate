const buttonStates = new WeakMap();
const finishTimers = new WeakMap();

function renderButtonContent(button, label, stateClass) {
    button.classList.remove('is-loading', 'is-success', 'is-error');
    button.classList.add(stateClass);

    const spinner = document.createElement('span');
    spinner.className = 'button-spinner';
    spinner.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.textContent = label;
    button.replaceChildren(spinner, text);
}

function clearFinishTimer(button) {
    clearTimeout(finishTimers.get(button));
    finishTimers.delete(button);
}

export function beginButtonFeedback(button, { loadingLabel = '处理中…', successLabel = '已完成' } = {}) {
    if (!button) {
        return { success() {}, error() {}, restore() {} };
    }
    if (button.dataset.uiBusy === 'true') return null;

    clearFinishTimer(button);
    buttonStates.set(button, {
        html: button.innerHTML,
        className: button.className,
        disabled: button.disabled,
        ariaBusy: button.getAttribute('aria-busy')
    });
    button.dataset.uiBusy = 'true';
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    renderButtonContent(button, loadingLabel, 'is-loading');

    const restore = () => {
        const original = buttonStates.get(button);
        if (!original) return;
        clearFinishTimer(button);
        button.innerHTML = original.html;
        button.className = original.className;
        button.disabled = original.disabled;
        if (original.ariaBusy === null) button.removeAttribute('aria-busy');
        else button.setAttribute('aria-busy', original.ariaBusy);
        delete button.dataset.uiBusy;
        buttonStates.delete(button);
    };

    const settle = (label, stateClass, { holdMs = 1400, keepDisabled = false } = {}) => {
        button.classList.remove('is-loading');
        button.classList.add(stateClass);
        const text = button.querySelector('span:last-child');
        if (text) text.textContent = label;
        button.setAttribute('aria-busy', 'false');
        if (keepDisabled) {
            button.disabled = true;
            return;
        }
        finishTimers.set(button, setTimeout(restore, holdMs));
    };

    return {
        success(label = successLabel, options = {}) {
            settle(label, 'is-success', options);
        },
        error(label = '', options = {}) {
            settle(label || '请重试', 'is-error', { holdMs: 1800, ...options });
        },
        restore
    };
}
