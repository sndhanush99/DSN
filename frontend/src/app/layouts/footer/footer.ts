
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FooterActions } from './footer-actions/footer-actions';


@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, FooterActions],
  templateUrl: './footer.html',
  styleUrl: './footer.css'
})
export class Footer {

  readonly currentYear = new Date().getFullYear();

}
