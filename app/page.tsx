'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Minus, Plus, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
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
  badge?: string;
};

type CartItem = Product & { variant: string; quantity: number };

const products: Product[] = [
  { id: 1, name: 'ShineOn Lip Jelly', brand: 'Tower 28', price: 90000, originalPrice: 110000, image: '/product-1.jpg', category: 'Labios', description: 'Brillo labial hidratante con acabado jugoso y luminoso.', variants: ['Coconut', 'Sesame'], badge: 'Favorito' },
  { id: 2, name: 'Flawless Face & Eye Brush Set', brand: 'e.l.f.', price: 90000, originalPrice: 110000, image: '/product-2.jpg', category: 'Sets', description: 'Set de 6 brochas esenciales para rostro y ojos.', variants: ['Set único'] },
  { id: 3, name: 'Lip Liner', brand: 'Sephora Collection', price: 65000, originalPrice: 84000, image: '/product-3.jpg', category: 'Labios', description: 'Delineador cremoso para definir y realzar los labios.', variants: ['Tono 05', 'Tono 11', 'Tono 18'] },
  { id: 4, name: 'Cream Glide Lip Liner', brand: 'e.l.f.', price: 20000, image: '/product-4.jpg', category: 'Labios', description: 'Lápiz suave de alta pigmentación en cinco tonos esenciales.', variants: ['Negro', 'Terracota', 'Nude', 'Vino', 'Café'], badge: 'Precio especial' },
  { id: 5, name: 'Halo Glow Silky Powder Highlighter', brand: 'e.l.f.', price: 55000, originalPrice: 65000, image: '/product-5.jpg', category: 'Rostro', description: 'Iluminador sedoso con microbrillos para un glow de cristal.', variants: ["Flamin' Gold", 'Soft Pearl Era'] },
  { id: 6, name: 'Brazilian 4 Play Travel Set', brand: 'Sol de Janeiro', price: 180000, originalPrice: 210000, image: '/product-6.jpg', category: 'Cuidado', description: 'Trío Cheirosa 62 con gel, Bum Bum Cream y bruma corporal.', variants: ['Kit Cheirosa 62'], badge: 'Kit' },
  { id: 7, name: 'The Jet Lag Essentials Set', brand: 'Summer Fridays', price: 180000, originalPrice: 210000, image: '/product-7.jpg', category: 'Cuidado', description: 'Rutina hidratante de viaje para recuperar una piel descansada.', variants: ['Set único'], badge: 'Kit' },
  { id: 8, name: 'Squeeze Me More Lip Balm Duo', brand: 'e.l.f.', price: 45000, originalPrice: 55000, image: '/product-8.jpg', category: 'Labios', description: 'Dúo de bálsamos nutritivos con aromas irresistibles.', variants: ['Bubblegum + Cherry', 'Mango + Watermelon'] },
  { id: 9, name: 'Sheer For It Blush Tint', brand: 'e.l.f.', price: 35000, originalPrice: 40000, image: '/product-9.jpg', category: 'Rostro', description: 'Tinta modulable para dar color fresco a labios y mejillas.', variants: ['Pink Positive', 'Cherry Cola', 'Orange Crush', 'Plums Up', 'Left on Red'], badge: '5 tonos' },
];

const categories = ['Todos', 'Labios', 'Rostro', 'Cuidado', 'Sets'] as const;
const formatCOP = (value: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value);

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<(typeof categories)[number]>('Todos');
  const [selectedVariants, setSelectedVariants] = useState<Record<number, string>>(Object.fromEntries(products.map((product) => [product.id, product.variants[0]])));
  const [cart, setCart] = useState<CartItem[]>([]);
  const [addedId, setAddedId] = useState<number | null>(null);

  const visibleProducts = useMemo(() => activeCategory === 'Todos' ? products : products.filter((product) => product.category === activeCategory), [activeCategory]);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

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
    window.setTimeout(() => setAddedId(null), 1200);
  }

  function changeQuantity(id: number, variant: string, delta: number) {
    setCart((current) => current.map((item) => item.id === id && item.variant === variant ? { ...item, quantity: item.quantity + delta } : item).filter((item) => item.quantity > 0));
  }

  function removeItem(id: number, variant: string) {
    setCart((current) => current.filter((item) => !(item.id === id && item.variant === variant)));
  }

  function whatsappUrl() {
    const lines = cart.map((item) => `• ${item.brand} ${item.name} — ${item.variant} — ${item.quantity} x ${formatCOP(item.price)}`);
    const message = ['Hola, Gostosa 💋 Quiero realizar este pedido:', '', ...lines, '', `Total: ${formatCOP(total)} COP`, '', '¿Me confirmas disponibilidad, por favor?'].join('\n');
    return `https://wa.me/573008137508?text=${encodeURIComponent(message)}`;
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="announcement">Envíos en Colombia ✦ Compra fácil por WhatsApp</div>

      <header className="site-header">
        <a className="wordmark" href="#inicio" aria-label="Gostosa, ir al inicio">GOSTOSA<span>✦</span></a>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Navegación principal">
          <a href="#productos">Productos</a>
          <a href="#como-comprar">Cómo comprar</a>
          <a href="https://instagram.com/gostosa.cosmetics" target="_blank" rel="noreferrer">Instagram</a>
        </nav>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" className="cart-trigger h-11 rounded-full border-[#d7bfb5] bg-[#fffaf4] px-4 text-[#5b1a1e]" />}>
            <ShoppingBag aria-hidden="true" /><span className="hidden sm:inline">Mi bolsa</span><span className="cart-count">{itemCount}</span>
          </SheetTrigger>
          <CartPanel cart={cart} total={total} changeQuantity={changeQuantity} removeItem={removeItem} whatsappUrl={whatsappUrl} />
        </Sheet>
      </header>

      <section id="inicio" className="hero-shell">
        <div className="hero-copy">
          <p className="eyebrow"><Sparkles aria-hidden="true" /> Belleza para sentirte tú</p>
          <h1>Tu nueva obsesión<br />de belleza.</h1>
          <p>Descubre maquillaje y skincare elegidos para hacerte brillar todos los días.</p>
          <a className="hero-button" href="#productos">Ver colección <ChevronDown aria-hidden="true" /></a>
        </div>
      </section>

      <section className="benefits" aria-label="Beneficios">
        <p><span>01</span> Productos seleccionados</p>
        <p><span>02</span> Atención personalizada</p>
        <p><span>03</span> Pedido directo por WhatsApp</p>
      </section>

      <section id="productos" className="catalog-section">
        <div className="section-heading">
          <div><p className="eyebrow">El beauty drop</p><h2>Escoge tu favorito</h2></div>
          <p className="section-note">9 productos seleccionados para elevar tu rutina.</p>
        </div>

        <div className="category-tabs" role="group" aria-label="Filtrar productos por categoría">
          {categories.map((category) => (
            <button type="button" key={category} className={activeCategory === category ? 'active' : ''} onClick={() => setActiveCategory(category)} aria-pressed={activeCategory === category}>{category}</button>
          ))}
        </div>

        <div className="product-grid">
          {visibleProducts.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-image">
                <Image src={product.image} alt={`${product.brand} ${product.name}`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                {product.badge && <span className="product-badge">{product.badge}</span>}
              </div>
              <div className="product-info">
                <p className="product-brand">{product.brand}</p>
                <div className="product-title-row">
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
                <fieldset>
                  <legend>{product.variants.length > 1 ? 'Elige tu opción' : 'Presentación'}</legend>
                  <div className="variant-list">
                    {product.variants.map((variant) => (
                      <button key={variant} type="button" className={selectedVariants[product.id] === variant ? 'selected' : ''} onClick={() => setSelectedVariants((current) => ({ ...current, [product.id]: variant }))}>
                        {selectedVariants[product.id] === variant && <Check aria-hidden="true" />}{variant}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Button onClick={() => addToCart(product)} className="add-button h-12 w-full rounded-full text-[0.78rem] font-bold uppercase tracking-[0.12em]">
                  {addedId === product.id ? <><Check aria-hidden="true" /> Agregado</> : <><Plus aria-hidden="true" /> Agregar a mi bolsa</>}
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="como-comprar" className="how-section">
        <div className="how-copy"><p className="eyebrow">Así de fácil</p><h2>Elige. Confirma.<br />Siéntete Gostosa.</h2></div>
        <ol>
          <li><span>1</span><div><strong>Selecciona</strong><p>Agrega tus productos, tonos y cantidades.</p></div></li>
          <li><span>2</span><div><strong>Revisa tu bolsa</strong><p>Confirma que todo esté justo como lo quieres.</p></div></li>
          <li><span>3</span><div><strong>Escríbenos</strong><p>Envía el pedido listo por WhatsApp y coordinamos contigo.</p></div></li>
        </ol>
      </section>

      <footer>
        <a className="wordmark footer-wordmark" href="#inicio">GOSTOSA<span>✦</span></a>
        <p>Feel Gostosa.</p>
        <a href="https://instagram.com/gostosa.cosmetics" target="_blank" rel="noreferrer"><span aria-hidden="true">@</span> @gostosa.cosmetics</a>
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
    </main>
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
        <div className="total-row"><span>Total</span><strong>{formatCOP(total)}</strong></div>
        <p className="cart-help">La disponibilidad y el envío se confirman por WhatsApp.</p>
        {cart.length > 0 && <a className="whatsapp-button" href={whatsappUrl()} target="_blank" rel="noreferrer">Pedir por WhatsApp</a>}
      </SheetFooter>
    </SheetContent>
  );
}
