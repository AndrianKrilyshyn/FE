import { Pipe, PipeTransform } from '@angular/core';

export interface TrustScoreDisplay {
  label: string;
  cssClass: string;
}

@Pipe({ name: 'trustScore', standalone: true })
export class TrustScorePipe implements PipeTransform {
  transform(value: number | null | undefined): TrustScoreDisplay {
    if (value == null) {
      return { label: 'Pending', cssClass: 'badge' };
    }
    if (value >= 80) {
      return { label: 'High', cssClass: 'badge badge-success' };
    }
    if (value >= 50) {
      return { label: 'Medium', cssClass: 'badge badge-warning' };
    }
    return { label: 'Low', cssClass: 'badge badge-danger' };
  }
}
