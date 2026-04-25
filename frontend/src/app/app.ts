import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly fb = inject(FormBuilder);

  claims = signal<any[]>([]);
  selectedClaim = signal<any | null>(null);
  errorMessage = signal<string | null>(null);

  damageForm = this.fb.nonNullable.group({
    part: ['', Validators.required],
    severity: ['low', Validators.required],
    imageUrl: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0)]],
    score: [1, [Validators.required, Validators.min(1), Validators.max(10)]],
  });

  selectedTotal = computed(() => {
    const claim = this.selectedClaim();

    if (!claim) return 0;

    return claim.damages.reduce(
      (total: number, damage: any) => total + Number(damage.price),
      0,
    );
  });

  async ngOnInit() {
    await this.loadClaims();
  }

  async loadClaims() {
    const response = await fetch('http://localhost:3000/claims');
    const data = await response.json();
    this.claims.set(data);
  }

  selectClaim(claim: any) {
    this.errorMessage.set(null);
    this.selectedClaim.set(claim);

    if (claim.status !== 'Pending') {
      this.damageForm.disable();
    } else {
      this.damageForm.enable();
    }
  }

  canManageDamages(): boolean {
    return this.selectedClaim()?.status === 'Pending';
  }

  async addDamage() {
    const claim = this.selectedClaim();

    if (!claim || this.damageForm.invalid || !this.canManageDamages()) {
      this.damageForm.markAllAsTouched();
      return;
    }

    const rawValue = this.damageForm.getRawValue();

    const payload = {
      ...rawValue,
      price: Number(rawValue.price),
      score: Number(rawValue.score),
    };

    const response = await fetch(
      `http://localhost:3000/claims/${claim._id}/damages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      },
    );

    const updatedClaim = await response.json();

    this.updateClaimState(updatedClaim);

    this.damageForm.reset({
      part: '',
      severity: 'low',
      imageUrl: '',
      price: 0,
      score: 1,
    });
  }

  async updateStatus(status: string) {
    const claim = this.selectedClaim();

    if (!claim) return;

    this.errorMessage.set(null);

    const response = await fetch(
      `http://localhost:3000/claims/${claim._id}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      },
    );

    const data = await response.json();

    if (!response.ok) {
      this.errorMessage.set(data.message ?? 'Unable to update status');
      return;
    }

    this.updateClaimState(data);
  }

  private updateClaimState(updatedClaim: any) {
    this.selectedClaim.set(updatedClaim);

    this.claims.update((claims) =>
      claims.map((currentClaim) =>
        currentClaim._id === updatedClaim._id ? updatedClaim : currentClaim,
      ),
    );

    if (updatedClaim.status !== 'Pending') {
      this.damageForm.disable();
    } else {
      this.damageForm.enable();
    }
  }
}
