import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  claims = signal<any[]>([]);

  async ngOnInit() {
    const response = await fetch('http://localhost:3000/claims');
    const data = await response.json();

    this.claims.set(data);
  }
}
