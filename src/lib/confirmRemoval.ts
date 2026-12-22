import { translations } from '../translations/i18n';
import type { Language } from '../types';

export function confirmRemoval(language: Language, record: string, message = translations[language].confirmDelete): Promise<boolean> {
  const t = translations[language];
  const dialog = document.createElement('dialog');
  dialog.className = 'order-delete-dialog';
  dialog.setAttribute('aria-label', message);
  const form = document.createElement('form');
  form.method = 'dialog';
  const heading = document.createElement('h2');
  heading.textContent = message;
  const description = document.createElement('p');
  description.textContent = record;
  description.style.overflowWrap = 'anywhere';
  const footer = document.createElement('footer');
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = t.cancel;
  cancel.onclick = () => dialog.close();
  const confirm = document.createElement('button');
  confirm.type = 'submit';
  confirm.value = 'delete';
  confirm.textContent = t.delete;
  footer.append(cancel, confirm);
  form.append(heading, description, footer);
  dialog.append(form);
  document.body.append(dialog);
  return new Promise(resolve => {
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === 'delete');
    };
    dialog.showModal();
    cancel.focus();
  });
}
