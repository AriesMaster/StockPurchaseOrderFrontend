import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timeout } from 'rxjs';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Breadcrumbs } from '../../shared/components/breadcrumbs/breadcrumbs';
import { SupplierService } from './services/supplier.service';
import { SupplierPage } from './models/supplier.models';
import { ProductService } from '../products/services/product.service';
import { ProductPage } from '../products/models/product.models';
import { SupplierCatalogueService, OfferPage, SupplierOffer } from './services/supplier-catalogue.service';
import { toApiProblem } from '../../core/api-problem';

@Component({
 selector:'app-supplier-catalogue',
 imports:[CurrencyPipe,PageHeader,Breadcrumbs],
 templateUrl: './supplier-catalogue.html',
 styleUrls: ['../purchase-orders/purchase-order-directory.scss', './supplier-catalogue.scss']
})
export class SupplierCatalogue {
 private readonly supplierApi=inject(SupplierService);private readonly productApi=inject(ProductService);private readonly api=inject(SupplierCatalogueService);private readonly destroy=inject(DestroyRef);
 readonly suppliers=signal<SupplierPage|null>(null);readonly products=signal<ProductPage|null>(null);readonly offers=signal<OfferPage|null>(null);
 readonly supplierId=signal<number|null>(null);readonly supplierName=signal('');readonly sku=signal('');readonly price=signal('');
 readonly busy=signal(false);readonly error=signal('');readonly notice=signal('');
 supplierSearch='';productSearch='';
 constructor(){this.loadSuppliers(0);}
 private run<T>(request:import('rxjs').Observable<T>,next:(value:T)=>void){
  this.busy.set(true);this.error.set('');
  request.pipe(timeout(30000),takeUntilDestroyed(this.destroy)).subscribe({next:value=>{this.busy.set(false);next(value);},error:err=>{this.busy.set(false);this.error.set(toApiProblem(err).detail);}});
 }
 loadSuppliers(page:number){if(!this.busy())this.run(this.supplierApi.list(page,20,this.supplierSearch,true),value=>this.suppliers.set(value));}
 choose(value:string){
  const s=this.suppliers()?.content.find(s=>s.id===Number(value));if(!s||this.busy())return;
  this.supplierId.set(s.id);this.supplierName.set(s.name);this.sku.set('');this.price.set('');this.offers.set(null);this.products.set(null);this.notice.set('');this.productSearch='';
  this.run(this.productApi.list(0,20,'',true),value=>{this.products.set(value);this.loadOffers(0);});
 }
 loadProducts(page:number){if(!this.busy())this.run(this.productApi.list(page,20,this.productSearch,true),value=>this.products.set(value));}
 loadOffers(page:number){const id=this.supplierId();if(id&&!this.busy())this.run(this.api.list(id,page,20,'',false),value=>this.offers.set(value));}
 selectProduct(value:string){const p=this.products()?.content.find(p=>p.sku===value);this.sku.set(p?.sku??'');this.price.set(p?String(p.unitPrice):'');}
 edit(offer:SupplierOffer){this.sku.set(offer.sku);this.price.set(offer.unitPrice.toFixed(2));}
 validPrice(){return /^\d{1,10}(\.\d{1,2})?$/.test(this.price());}
 NumberValue(){return Number(this.price());}
 save(sku:string,price:number,active:boolean){const id=this.supplierId();if(!id||!sku||this.busy())return;this.run(this.api.put(id,sku,price,active),()=>{this.notice.set('Supplier catalogue updated.');this.sku.set('');this.price.set('');this.loadOffers(0);});}
}
