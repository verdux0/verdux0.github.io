import { projectLink } from '../listView.js';

// Cartel común para proyectos. En ordenador sale a la derecha; en móvil sube desde abajo (lo decide el CSS).
export class Card {
  constructor(el, { onClose } = {}) {
    this.el = el;
    this.onClose = onClose;
    this.title = el.querySelector('#card-title');
    this.fields = Object.fromEntries([...el.querySelectorAll('[data-field]')].map((n) => [n.dataset.field, n]));
    el.querySelector('.card-close').addEventListener('click', () => this.close());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open(project) {
    this.title.textContent = project.name;
    this.fields.what.textContent = project.what;
    this.fields.learned.textContent = project.learned;
    this.fields.tech.replaceChildren(
      ...(project.tech || []).map((t) => Object.assign(document.createElement('li'), { textContent: t })),
    );
    this.fields.tech.hidden = !project.tech?.length;
    const link = projectLink(project);
    this.fields.url.hidden = !link;
    if (link) {
      this.fields.url.href = link.href;
      this.fields.url.textContent = link.label;
      this.fields.url.target = link.external ? '_blank' : '_self';
    }
    this.el.hidden = false;
    document.body.classList.add('card-open');
    requestAnimationFrame(() => this.el.classList.add('open'));
  }

  close() {
    if (!this.isOpen) return;
    this.el.classList.remove('open');
    this.el.hidden = true;
    document.body.classList.remove('card-open');
    this.onClose?.();
  }
}
