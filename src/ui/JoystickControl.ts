export class VirtualJoystick {
  private readonly base: HTMLElement;
  private readonly knob: HTMLElement;
  private readonly onVectorChange: (x: number, y: number) => void;
  private readonly maxRadius = 38;
  private readonly deadzone = 0.08;

  private activePointerId: number | null = null;
  private centerX = 0;
  private centerY = 0;

  constructor(
    base: HTMLElement,
    knob: HTMLElement,
    onVectorChange: (x: number, y: number) => void
  ) {
    this.base = base;
    this.knob = knob;
    this.onVectorChange = onVectorChange;
    this.bindEvents();
  }

  public reset(): void {
    this.activePointerId = null;
    this.base.classList.remove('active');
    this.knob.style.transform = 'translate3d(0px, 0px, 0)';
    this.onVectorChange(0, 0);
  }

  private bindEvents(): void {
    this.base.addEventListener('pointerdown', (e) => {
      if (this.activePointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();

      this.activePointerId = e.pointerId;
      this.base.setPointerCapture(e.pointerId);
      this.base.classList.add('active');

      const rect = this.base.getBoundingClientRect();
      this.centerX = rect.left + rect.width * 0.5;
      this.centerY = rect.top + rect.height * 0.5;
      this.updateFromClientPoint(e.clientX, e.clientY);
    });

    this.base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      e.stopPropagation();
      this.updateFromClientPoint(e.clientX, e.clientY);
    });

    const release = (e: PointerEvent) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      e.stopPropagation();
      this.reset();
    };

    this.base.addEventListener('pointerup', release);
    this.base.addEventListener('pointercancel', release);
    this.base.addEventListener('lostpointercapture', () => {
      if (this.activePointerId !== null) {
        this.reset();
      }
    });
  }

  private updateFromClientPoint(clientX: number, clientY: number): void {
    const dx = clientX - this.centerX;
    const dy = clientY - this.centerY;
    const dist = Math.hypot(dx, dy);

    const clampedDist = Math.min(this.maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const offsetX = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const offsetY = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    this.knob.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)`;

    const norm = clampedDist / this.maxRadius;
    if (norm < this.deadzone) {
      this.onVectorChange(0, 0);
      return;
    }

    const scaled = (norm - this.deadzone) / (1 - this.deadzone);
    this.onVectorChange(Math.cos(angle) * scaled, Math.sin(angle) * scaled);
  }
}
