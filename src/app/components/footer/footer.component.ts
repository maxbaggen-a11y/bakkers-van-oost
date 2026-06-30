import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <footer id="contact" class="bg-coffee text-cream py-20">
      <div class="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-16">
        <div>
          <h2 class="text-3xl font-headings mb-8">Vind ons in Oost</h2>
          <div class="space-y-4 font-body text-cream/80">
            <p class="text-lg">
              Sumatrastraat 42<br>
              1094 ND Amsterdam
            </p>
            <p>
              Email: info&#64;bakkersvanoost.nl<br>
              Tel: 020 123 4567
            </p>
          </div>
        </div>
        <div>
          <h2 class="text-3xl font-headings mb-8">Openingstijden</h2>
          <div class="space-y-2 font-body text-cream/80">
            <div class="flex justify-between border-b border-cream/10 pb-2">
              <span>Maandag - Vrijdag</span>
              <span>08:00 - 18:00</span>
            </div>
            <div class="flex justify-between border-b border-cream/10 pb-2">
              <span>Zaterdag</span>
              <span>08:30 - 17:00</span>
            </div>
            <div class="flex justify-between pb-2">
              <span>Zondag</span>
              <span>Gesloten</span>
            </div>
          </div>
        </div>
      </div>
      <div class="max-w-7xl mx-auto px-4 mt-20 pt-8 border-t border-cream/10 text-center font-body text-sm text-cream/50">
        <p>&copy; {{ currentYear }} De Bakkers Van Oost. Ambachtelijk gebakken in Amsterdam.</p>
      </div>
    </footer>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class FooterComponent {
  currentYear = new Date().getFullYear();
}
