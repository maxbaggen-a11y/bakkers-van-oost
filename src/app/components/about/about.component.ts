import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section id="over-ons" class="py-24 bg-cream">
      <div class="max-w-4xl mx-auto px-4 text-center">
        <h2 class="text-4xl md:text-5xl font-headings text-coffee mb-8">Puur Vakmanschap</h2>
        <div class="space-y-6 text-lg text-coffee/80 leading-relaxed font-body">
          <p>
            Bij <span class="text-terracotta font-semibold">De Bakkers Van Oost</span> geloven we in de kracht van eenvoud. Sinds onze opening aan de Sumatrastraat streven we naar het bakken van het lekkerste brood van Amsterdam, zonder compromissen.
          </p>
          <p>
            Onze filosofie is simpel: <span class="italic">zero additives</span>. We gebruiken alleen biologisch meel, water, zeezout en onze eigen gekoesterde zuurdesemcultuur. Geen broodverbeteraars, geen suikers, alleen tijd en passie.
          </p>
          <p>
            Elk brood krijgt bij ons minimaal 24 uur de tijd om te rijzen. Dit zorgt niet alleen voor een ongeëvenaarde smaak en een knapperige korst, maar maakt het brood ook makkelijker verteerbaar. Proef het verschil van echt ambacht.
          </p>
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
export class AboutComponent {}
