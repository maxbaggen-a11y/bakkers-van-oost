import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div #container class="relative h-[200vh] -mt-20">
      <div class="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center">
        <div
          #heroImage
          id="heroImage"
          class="absolute inset-0 w-full h-full bg-cover bg-center will-change-transform hero-animate"
          [style.background-image]="'url(' + imageUrl + ')'"
          [style.transform]="transformStyle()"
          [style.opacity]="opacityStyle()"
        >
          <div class="absolute inset-0 bg-black/30"></div>
        </div>
        <div
          class="relative z-10 text-center px-4 hero-animate"
          [style.opacity]="opacityStyle()"
        >
          <h1 class="text-5xl md:text-7xl text-white mb-4 drop-shadow-lg">Ambachtelijk Brood</h1>
          <p class="text-xl md:text-2xl text-white font-body max-w-2xl mx-auto drop-shadow-md">
            Vers gebakken in het hart van Amsterdam Oost, zonder toevoegingen.
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    /* CSS Scroll-driven animation for supporting browsers */
    @supports (animation-timeline: scroll()) {
      @media (prefers-reduced-motion: no-preference) {
        .hero-animate {
          animation: hero-scroll linear forwards;
          animation-timeline: scroll();
          animation-range: 0 60vh;
        }

        @keyframes hero-scroll {
          to {
            /* Only apply transform to the image, not the text container */
            transform: scale(0.8);
            opacity: 0;
          }
        }

        /* Prevent text container from scaling */
        div.hero-animate:not(#heroImage) {
           animation-name: hero-fade;
        }

        @keyframes hero-fade {
          to {
            opacity: 0;
          }
        }
      }
    }
  `]
})
export class HeroComponent implements AfterViewInit, OnDestroy {
  imageUrl = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=2000';

  @ViewChild('container') container!: ElementRef;

  transformStyle = signal('scale(1)');
  opacityStyle = signal('1');

  private animationFrameId?: number;
  private observer?: IntersectionObserver;
  private isVisible = false;

  ngAfterViewInit() {
    const supportsScrollTimeline = CSS.supports('animation-timeline', 'scroll()');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!supportsScrollTimeline && !prefersReducedMotion) {
      this.setupFallbackAnimation();
    }
  }

  private setupFallbackAnimation() {
    this.observer = new IntersectionObserver(
      (entries) => {
        this.isVisible = entries[0].isIntersecting;
        if (this.isVisible) {
          this.startAnimationLoop();
        } else {
          this.stopAnimationLoop();
        }
      },
      { threshold: [0, 1] }
    );
    this.observer.observe(this.container.nativeElement);
  }

  private startAnimationLoop() {
    const loop = () => {
      this.onScroll();
      if (this.isVisible) {
        this.animationFrameId = requestAnimationFrame(loop);
      }
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  private stopAnimationLoop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  ngOnDestroy() {
    this.stopAnimationLoop();
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  private onScroll = () => {
    const scrollY = window.scrollY;
    const maxScroll = window.innerHeight * 0.6; // 60vh

    if (scrollY <= maxScroll) {
      const progress = scrollY / maxScroll;
      const scale = 1 - (progress * 0.2); // 1.0 to 0.8
      const opacity = 1 - progress; // 1 to 0

      this.transformStyle.set(`scale(${scale})`);
      this.opacityStyle.set(`${opacity}`);
    } else {
      if (this.opacityStyle() !== '0') {
        this.transformStyle.set('scale(0.8)');
        this.opacityStyle.set('0');
      }
    }
  }
}
