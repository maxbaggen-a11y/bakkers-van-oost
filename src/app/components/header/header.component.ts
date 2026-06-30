import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="fixed top-0 left-0 w-full z-50 bg-cream/90 backdrop-blur-sm shadow-sm transition-all duration-300">
      <nav class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <div class="flex items-center">
          <span class="text-2xl font-headings font-bold text-coffee">De Bakkers Van Oost</span>
        </div>
        <div class="hidden md:flex space-x-8">
          <a href="#over-ons" class="text-coffee hover:text-terracotta transition-colors font-medium">Over Ons</a>
          <a href="#assortiment" class="text-coffee hover:text-terracotta transition-colors font-medium">Assortiment</a>
          <a href="#contact" class="text-coffee hover:text-terracotta transition-colors font-medium">Contact</a>
        </div>
        <div class="md:hidden">
          <!-- Mobile menu button could go here if needed -->
        </div>
      </nav>
    </header>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `
  ]
})
export class HeaderComponent {}
