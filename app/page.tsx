'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Check, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X, ZoomIn } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

type Product = {
  id: number;
  name: string;
  brand: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: 'Labios' | 'Rostro' | 'Cuidado' | 'Sets';
  description: string;
  variants: string[];
};

type CartItem = Product & { variant: string; quantity: number };

const products: Product[] = [
  { id: 1, name: 'ShineOn Lip Jelly', brand: 'Tower 28', price: 90000, originalPrice: 110000, image: '/product-1.jpg', category: 'Labios', description: 'Brillo labial hidratante con acabado jugoso y luminoso.', variants: ['Coconut', 'Sesame'] },
  { id: 2, name: 'Flawless Face & Eye Brush Set', brand: 'e.l.f.', price: 90000, originalPrice: 110000, image: '/product-2.jpg', category: 'Sets', description: 'Set de 6 brochas esenciales para rostro y ojos.', variants: ['Set único'] },
  { id: 3, name: 'Lip Liner', brand: 'Sephora Collection', price: 65000, originalPrice: 84000, image: '/product-3.jpg', category: 'Labios', description: 'Delineador cremoso para definir y realzar los labios.', variants: ['Tono 05', 'Tono 11', 'Tono 18'] },
  {
    id: 4,
    name: 'Cream Glide Lip Liner',
    brand: 'e.l.f.',
    price: 20000,
    image: '/product-4.jpg',
    category: 'Labios',
    description: 'Lápiz suave de alta pigmentación en cinco tonos esenciales.',
    // Los tonos siguen el orden de la foto, de izquierda a derecha.
    variants: ['Dark Cocoa', 'Cinnamatic', 'Truth or Bare', 'Mauve Aside', 'Espresso Martini'],
  },
  { id: 5, name: 'Halo Glow Silky Powder Highlighter', brand: 'e.l.f.', price: 55000, originalPrice: 65000, image: '/product-5.jpg', category: 'Rostro', description: 'Iluminador sedoso con microbrillos para un glow de cristal.', variants: ["Flamin' Gold", 'Soft Pearl Era'] },
  { id: 6, name: 'Brazilian 4 Play Travel Set', brand: 'Sol de Janeiro', price: 180000, originalPrice: 210000, image: '/product-6.jpg', category: 'Cuidado', description: 'Trío Cheirosa 62 con gel, Bum Bum Cream y bruma corporal.', variants: ['Kit Cheirosa 62'] },
  { id: 7, name: 'The Jet Lag Essentials Set', brand: 'Summer Fridays', price: 180000, originalPrice: 210000, image: '/product-7.jpg', category: 'Cuidado', description: 'Rutina hidratante de viaje para recuperar una piel descansada.', variants: ['Set único'] },
  { id: 8, name: 'Squeeze Me More Lip Balm Duo', brand: 'e.l.f.', price: 45000, originalPrice: 55000, image: '/product-8.jpg', category: 'Labios', description: 'Dúo de bálsamos nutritivos con aromas irresistibles.', variants: ['Bubblegum + Cherry', 'Mango + Watermelon'] },
  { id: 9, name: 'Sheer For It Blush Tint', brand: 'e.l.f.', price: 35000, originalPrice: 40000, image: '/product-9.jpg', category: 'Rostro', description: 'Tinta modulable para dar color fresco a labios y mejillas.', variants: ['Pink Positive', 'Cherry Cola', 'Orange Crush', 'Plums Up', 'Left on Red'] },
];

const categories = ['Todos', 'Labios', 'Rostro', 'Cuidado', 'Sets'] as const;
const formatCOP = (value: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value);
const whatsapp = 'https://wa.me/573008137508';
const contactUrl = `${whatsapp}?text=${encodeURIComponent('Hola, Gostosa. Quisiera consultar la disponibilidad de un producto.')}`;

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<(typeof categories)[number]>('Todos');
  const [selectedVariants, setSelectedVariants] = useState<Record<number, string>>(Object.fromEntries(products.map((product) => [product.id, product.variants[0]])));
  const [cart, setCart] = useState<CartItem[]>([]);
  const [addedId, setAddedId] = useState<number | null>(null);
  const feedbackTimer = useRef<number | undefined>(undefined);

  const visibleProducts = activeCategory === 'Todos' ? products : products.filter((product) => product.category === activeCategory);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  useEffect(() => () => window.clearTimeout(feedbackTimer.current), []);

  useEffect(() => {
    const context = (document as Document & { modelContext?: { registerTool: (tool: Record<string, unknown>, options?: { signal?: AbortSignal }) => void | Promise<void> } }).modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();

    const registrations = [
      context.registerTool({
        name: 'read_gostosa_catalog',
        title: 'Consultar catálogo de Gostosa',
        description: 'Devuelve los productos disponibles, sus precios y variantes antes de preparar un pedido.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, untrustedContentHint: false },
        execute() {
          return { currency: 'COP', products: products.map(({ id, brand, name, price, variants }) => ({ id, brand, name, price, variants })) };
        },
      }, { signal: lifecycle.signal }),
      context.registerTool({
        name: 'stage_gostosa_order',
        title: 'Preparar pedido de Gostosa',
        description: 'Agrega una selección válida de productos y variantes a la bolsa visible. No envía el pedido; el cliente confirma por WhatsApp.',
        inputSchema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                properties: { productId: { type: 'integer' }, variant: { type: 'string' }, quantity: { type: 'integer', minimum: 1, maximum: 10 } },
                required: ['productId'],
                additionalProperties: false,
              },
            },
          },
          required: ['items'],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: false, untrustedContentHint: false },
        execute(input: unknown) {
          if (!input || typeof input !== 'object' || !Array.isArray((input as { items?: unknown }).items)) throw new Error('Debes enviar al menos un producto.');
          const next = (input as { items: Array<{ productId?: unknown; variant?: unknown; quantity?: unknown }> }).items.map((requested) => {
            const product = products.find((entry) => entry.id === requested.productId);
            if (!product) throw new Error(`Producto no válido: ${String(requested.productId)}`);
            const variant = typeof requested.variant === 'string' ? requested.variant : product.variants[0];
            if (!product.variants.includes(variant)) throw new Error(`La variante ${variant} no está disponible para ${product.name}.`);
            const quantity = requested.quantity === undefined ? 1 : Number(requested.quantity);
            if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) throw new Error('La cantidad debe estar entre 1 y 10.');
            return { ...product, variant, quantity };
          });
          setCart(next);
          return { status: 'staged', itemCount: next.reduce((sum, item) => sum + item.quantity, 0), totalCOP: next.reduce((sum, item) => sum + item.price * item.quantity, 0) };
        },
      }, { signal: lifecycle.signal }),
    ];

    Promise.all(registrations.map((registration) => Promise.resolve(registration))).catch(() => undefined);
    return () => lifecycle.abort();
  }, []);

  function addToCart(product: Product) {
    const variant = selectedVariants[product.id];
    setCart((current) => {
      const match = current.find((item) => item.id === product.id && item.variant === variant);
      if (match) return current.map((item) => item.id === product.id && item.variant === variant ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { ...product, variant, quantity: 1 }];
    });
    setAddedId(product.id);
    window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => setAddedId(null), 1200);
  }

  function changeQuantity(id: number, variant: string, delta: number) {
    setCart((current) => current.map((item) => item.id === id && item.variant === variant ? { ...item, quantity: item.quantity + delta } : item).filter((item) => item.quantity > 0));
  }

  function removeItem(id: number, variant: string) {
    setCart((current) => current.filter((item) => !(item.id === id && item.variant === variant)));
  }

  function whatsappUrl() {
    const lines = cart.map((item) => `• ${item.brand} ${item.name} — ${item.variant} — ${item.quantity} x ${formatCOP(item.price)}`);
    const message = ['Hola, Gostosa 💋 Quiero realizar este pedido:', '', ...lines, '', `Subtotal de productos: ${formatCOP(total)} COP`, '', '¿Me confirmas disponibilidad y envío, por favor?'].join('\n');
    return `${whatsapp}?text=${encodeURIComponent(message)}`;
  }

  return (
    <div id="inicio" className="storefront min-h-screen">
      <header className="site-header">
        <div className="header-inner">
          <a className="wordmark" href="#inicio" aria-label="Gostosa, ir al inicio">GOSTOSA<span aria-hidden="true">✦</span></a>
          <a className="contact-link" href={contactUrl} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden="true" /> WhatsApp
          </a>
          <Sheet>
            <SheetTrigger aria-label={`Mi bolsa, ${itemCount} productos`} render={<Button variant="outline" className="cart-trigger h-11 rounded-full px-3 sm:px-4" />}>
              <ShoppingBag aria-hidden="true" /><span className="hidden sm:inline">Mi bolsa</span><span className="cart-count" aria-hidden="true">{itemCount}</span>
            </SheetTrigger>
            <CartPanel cart={cart} total={total} changeQuantity={changeQuantity} removeItem={removeItem} whatsappUrl={whatsappUrl} />
          </Sheet>
        </div>
      </header>

      <main id="productos" className="catalog-section">
        <div className="section-heading">
          <h1>Maquillaje y skincare</h1>
          <p>Arma tu pedido. Te confirmamos disponibilidad y envío por WhatsApp.</p>
        </div>

        <div className="category-tabs" role="group" aria-label="Filtrar productos por categoría">
          {categories.map((category) => (
            <button type="button" key={category} className={activeCategory === category ? 'active' : ''} onClick={() => setActiveCategory(category)} aria-pressed={activeCategory === category}>{category}</button>
          ))}
        </div>

        <div className="product-grid">
          {visibleProducts.map((product) => (
            <article className="product-card" key={product.id}>
              <ProductPhoto product={product} />
              <div className="product-info">
                <p className="product-brand">{product.brand}</p>
                <div className="product-details">
                  <h3>{product.name}</h3>
                  <div className="product-prices">
                    {product.originalPrice && (
                      <del><span className="sr-only">Antes: </span>{formatCOP(product.originalPrice)}</del>
                    )}
                    <strong>
                      {product.originalPrice && <span className="sr-only">Ahora: </span>}
                      {formatCOP(product.price)}
                    </strong>
                  </div>
                </div>
                <p className="product-description">{product.description}</p>
                {product.variants.length > 1 && (
                  <label className="variant-select">
                    <span className="sr-only">Opción para {product.name}</span>
                    <select value={selectedVariants[product.id]} onChange={(event) => {
                      const variant = event.target.value;
                      setSelectedVariants((current) => ({ ...current, [product.id]: variant }));
                    }}>
                      {product.variants.map((variant) => <option key={variant}>{variant}</option>)}
                    </select>
                  </label>
                )}
                <Button onClick={() => addToCart(product)} aria-label={`Agregar ${product.name} a la bolsa`} className="add-button h-11 w-full rounded-full font-bold">
                  {addedId === product.id ? <><Check aria-hidden="true" /> Agregado</> : <><Plus aria-hidden="true" /> Agregar</>}
                </Button>
              </div>
            </article>
          ))}
        </div>
        <p className="sr-only" role="status">{addedId !== null ? `Producto agregado. ${itemCount} en tu bolsa.` : ''}</p>
      </main>

      <footer>
        <a className="wordmark footer-wordmark" href="#inicio">GOSTOSA<span>✦</span></a>
        <p>Feel Gostosa.</p>
        <a href="https://instagram.com/gostosa.cosmetics" target="_blank" rel="noreferrer">@gostosa.cosmetics</a>
        <small>© 2026 Gostosa Cosmetics</small>
      </footer>

      {itemCount > 0 && (
        <Sheet>
          <SheetTrigger render={<Button className="mobile-cart-bar h-14 rounded-full md:hidden" />}>
            <span><ShoppingBag aria-hidden="true" /> {itemCount} {itemCount === 1 ? 'producto' : 'productos'}</span><strong>Ver bolsa · {formatCOP(total)}</strong>
          </SheetTrigger>
          <CartPanel cart={cart} total={total} changeQuantity={changeQuantity} removeItem={removeItem} whatsappUrl={whatsappUrl} />
        </Sheet>
      )}
    </div>
  );
}

function ProductPhoto({ product }: { product: Product }) {
  const name = `${product.brand} ${product.name}`;

  return (
    <Dialog>
      <DialogTrigger className="product-image" aria-label={`Ampliar foto de ${name}`}>
        <Image src={product.image} alt="" fill sizes="(max-width: 900px) 48vw, 390px" className="object-cover" />
        <span className="photo-zoom-icon" aria-hidden="true"><ZoomIn /></span>
      </DialogTrigger>
      <DialogContent className="product-photo-dialog" showCloseButton={false}>
        <div className="product-photo-header">
          <DialogTitle className="leading-snug">{name}</DialogTitle>
          <DialogClose render={<Button variant="outline" size="icon" className="size-11 shrink-0 rounded-full" />} aria-label="Cerrar foto">
            <X aria-hidden="true" />
          </DialogClose>
        </div>
        <div className="product-photo-full">
          <Image src={product.image} alt={`Foto completa de ${name}`} fill sizes="(max-width: 740px) calc(100vw - 3rem), 680px" className="object-contain" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CartPanel({ cart, total, changeQuantity, removeItem, whatsappUrl }: {
  cart: CartItem[];
  total: number;
  changeQuantity: (id: number, variant: string, delta: number) => void;
  removeItem: (id: number, variant: string) => void;
  whatsappUrl: () => string;
}) {
  return (
    <SheetContent className="cart-sheet w-[92vw] border-l-[#ecd9ce] bg-[#fffaf4] sm:max-w-md">
      <SheetHeader className="border-b border-[#ecd9ce] px-6 py-6">
        <SheetTitle className="font-display text-3xl text-[#8f0924]">Mi bolsa</SheetTitle>
        <SheetDescription>Revisa tus productos antes de pedir por WhatsApp.</SheetDescription>
      </SheetHeader>
      <div className="flex-1 overflow-y-auto px-6 py-3">
        {cart.length === 0 ? (
          <div className="empty-cart"><ShoppingBag aria-hidden="true" /><h3>Tu bolsa está esperando</h3><p>Agrega ese producto que te hizo ojitos.</p></div>
        ) : cart.map((item) => (
          <div className="cart-item" key={`${item.id}-${item.variant}`}>
            <div className="cart-thumb"><Image src={item.image} alt="" fill sizes="80px" className="object-cover" /></div>
            <div className="min-w-0 flex-1">
              <p>{item.brand}</p><h4>{item.name}</h4><span>{item.variant}</span>
              <div className="quantity-row">
                <button type="button" onClick={() => changeQuantity(item.id, item.variant, -1)} aria-label={`Quitar una unidad de ${item.name}`}><Minus /></button>
                <strong>{item.quantity}</strong>
                <button type="button" onClick={() => changeQuantity(item.id, item.variant, 1)} aria-label={`Agregar una unidad de ${item.name}`}><Plus /></button>
              </div>
            </div>
            <div className="cart-item-end">
              <button type="button" onClick={() => removeItem(item.id, item.variant)} aria-label={`Eliminar ${item.name}`}><Trash2 /></button>
              <strong>{formatCOP(item.price * item.quantity)}</strong>
            </div>
          </div>
        ))}
      </div>
      <SheetFooter className="border-t border-[#ecd9ce] bg-[#fff7ef] px-6 py-6">
        <div className="total-row"><span>Subtotal</span><strong>{formatCOP(total)}</strong></div>
        <p className="cart-help">La disponibilidad y el envío se confirman por WhatsApp.</p>
        {cart.length > 0 && <a className="whatsapp-button" href={whatsappUrl()} target="_blank" rel="noreferrer">Pedir por WhatsApp</a>}
      </SheetFooter>
    </SheetContent>
  );
}
