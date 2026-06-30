import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Product {
  name: string;
  description: string;
  image: string;
}

@Component({
  selector: 'app-assortment',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section id="assortiment" class="py-24 bg-white">
      <div class="max-w-7xl mx-auto px-4">
        <h2 class="text-4xl md:text-5xl font-headings text-coffee text-center mb-16">Ons Assortiment</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-12">
          @for (item of products; track item.name) {
            <div class="group">
              <div class="aspect-[4/5] overflow-hidden rounded-lg mb-6 shadow-md">
                <img
                  [src]="item.image"
                  [alt]="item.name"
                  class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                >
              </div>
              <h3 class="text-2xl font-headings text-coffee mb-2">{{ item.name }}</h3>
              <p class="text-coffee/70 font-body">{{ item.description }}</p>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class AssortmentComponent {
  products: Product[] = [
    {
      name: 'Klassiek Zuurdesem',
      description: 'Ons paradepaardje. 24 uur gerezen met een diepe, lichtzure smaak en een stevige korst.',
      image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&q=80&w=800'
    },
    {
      name: 'Franse Baguette',
      description: 'Traditioneel bereid met alleen de beste Franse bloem. Luchtig van binnen, krokant van buiten.',
      image: 'https://images.unsplash.com/photo-1597079910443-60c43fc4f729?auto=format&fit=crop&q=80&w=800'
    },
    {
      name: 'Viergranenbrood',
      description: 'Rijkgevuld met zonnebloempitten, lijnzaad, haver en sesam. Voedzaam en vol van smaak.',
      image: 'https://images.unsplash.com/photo-1550617931-e17a7b70dce2?auto=format&fit=crop&q=80&w=800'
    }
  ];
}
