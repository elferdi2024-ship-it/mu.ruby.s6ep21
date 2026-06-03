# 📖 Guía de Edición de la Wiki - Global MU Online

Esta guía describe la estructura del proyecto, cómo modificar el contenido de la Wiki, cómo agregar nuevas páginas y cómo utilizar los componentes especiales del motor de renderizado.

---

## 📂 Estructura del Contenido

Toda la información y guías de la wiki están almacenadas de forma plana y organizada en archivos Markdown:

*   **Ruta de las Guías:** [content/](file:///d:/PROYECTOS/Ruby%20MU/content/)
    *   Ejemplo: La guía del evento de Halloween se edita en `content/events/halloween-event.md`.
    *   Ejemplo: La información principal se edita en `content/server-information/main-information.md`.
*   **Imágenes Locales:** [public/images/](file:///d:/PROYECTOS/Ruby%20MU/public/images/)
    *   Todas las imágenes de las guías se almacenan de manera local aquí para garantizar un funcionamiento offline del 100%.
*   **Menú de Navegación y Rutas:** [src/config/site.config.ts](file:///d:/PROYECTOS/Ruby%20MU/src/config/site.config.ts)
    *   Define la estructura lateral de carpetas/secciones y sus respectivos enlaces y títulos.

---

## 🛠️ Cómo Editar o Agregar Contenido

### 1. Modificar una guía existente
Simplemente abre el archivo `.md` correspondiente dentro de `content/` y modifica su texto en formato Markdown.

### 2. Crear una nueva guía
1.  Crea un archivo `.md` en la subcarpeta deseada dentro de `content/`. Por ejemplo, `content/newbie-guide/my-new-guide.md`.
2.  Escribe el título principal con `# Título de la Guía` al principio del archivo.
3.  Agrega la guía al menú lateral en [src/config/site.config.ts](file:///d:/PROYECTOS/Ruby%20MU/src/config/site.config.ts) dentro de la sección correspondiente:
    ```typescript
    { title: "Mi Nueva Guía", path: "/newbie-guide/my-new-guide" }
    ```

---

## 🧩 Elementos Especiales (GitBook Widgets)

El renderizador de la Wiki soporta widgets avanzados de GitBook para dar un aspecto premium al diseño:

### 1. Cuadros de Información / Alertas (Hints)
Para agregar llamadas visuales atractivas, utiliza la sintaxis especial de GitBook:

*   **Mensaje de Éxito/Información Positiva (Verde):**
    ```markdown
    {% hint style="success" %}
    Este es un mensaje de éxito. ¡Perfecto para recompensas o consejos útiles!
    {% endhint %}
    ```
*   **Información General (Azul):**
    ```markdown
    {% hint style="info" %}
    Nota informativa importante sobre los requerimientos de nivel o reset.
    {% endhint %}
    ```
*   **Advertencia / Nota de Atención (Amarillo):**
    ```markdown
    {% hint style="warning" %}
    Advertencia sobre eventos temporales o ítems que no se pueden comerciar.
    {% endhint %}
    ```
*   **Error / Peligro (Rojo):**
    ```markdown
    {% hint style="danger" %}
    ¡Importante! Peligro de perder ítems si falla la combinación en la Máquina de Caos.
    {% endhint %}
    ```

### 2. Videos e Integraciones (Embeds)
Puedes incrustar videos de YouTube de forma responsiva y elegante con la siguiente sintaxis:
```markdown
{% embed url="https://www.youtube.com/watch?v=uoTPhRhhQM0" %}
```
El motor lo convertirá automáticamente en un reproductor de video responsivo con esquinas redondeadas y sombras fluidas.

### 3. Imágenes con Títulos (Figures)
Para insertar imágenes de forma elegante con centrado automático:
```html
<figure><img src="/images/efd56a351d87a95da60342b2d171a75d.png" alt=""><figcaption>Subtítulo opcional de la imagen</figcaption></figure>
```

### 4. Textos Destacados en Color (Marks)
Para resaltar palabras en rojo u otros colores:
```html
<mark style="color:red;">**¡IMPORTANTE!**</mark>
```

---

## 🛡️ Reglas de Traducción e Ítems Protegidos

Toda la web está en español, pero por coherencia con el cliente del juego (que suele estar en inglés), **los nombres de personajes, clases, ítems, joyas y habilidades no deben ser traducidos**.

El script de traducción automática protege los siguientes términos de forma nativa:
*   **Clases:** `Dark Wizard` (DW), `Dark Knight` (DK), `Fairy Elf` (FE), `Summoner` (SU), `Magic Gladiator` (MG), `Rage Fighter` (RF), `Dark Lord` (DL), etc.
*   **Sets / Grados de Ítems:** `Bloodangel`, `Darkangel`, `Holyangel`, `Awakening`, `Blue Eye`, `Silver Heart`, `Manticore`, `Brilliant`, `Apocalypse`, `Lightning`, `Temple Guard`, `Imperial`.
*   **Joyas:** `Jewel of Bless`, `Jewel of Soul`, `Jewel of Life`, `Jewel of Chaos`, `Jewel of Creation`, `Jewel of Harmony`, etc.
*   **Combos y Skills:** `Twisting Slash`, `Death Stab`, `Ice Storm`, `Red Storm`, etc.
*   **Monedas:** `Ruud`, `WCoin`, `WC`, `Zen`, `HuntP`.

---

## 🚀 Scripts Útiles

Si realizas ediciones masivas o agregas nuevos contenidos en inglés:

1.  **Ejecutar Traducción Automática:**
    Traduce todos los archivos nuevos o editados en `content/` al español respetando las palabras protegidas:
    ```powershell
    node scripts/translate_content.js
    ```
2.  **Actualizar el Buscador:**
    Regenera el índice de búsqueda en texto completo para que el buscador encuentre las nuevas palabras y secciones instantáneamente:
    ```powershell
    node scripts/generate_search_index.js
    ```
3.  **Compilar para Producción:**
    Valida que no existan errores de código o TypeScript y genera los archivos HTML estáticos ultra-rápidos:
    ```powershell
    npm run build
    ```
