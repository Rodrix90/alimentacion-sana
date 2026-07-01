# Recetario y Menús del Método SET

Esta aplicación web interactiva y ligera está diseñada para ayudarte a visualizar las recetas y menús del **Método SET**, basándose en los libros:
1. **Reinicio de 21 Días** (plan de alimentación diario y preparaciones base).
2. **Sanar el Terreno desde la Raíz** (principios del protocolo y las 6 etapas de la dieta de introducción).

El sitio web está optimizado para dispositivos móviles y computadoras de escritorio, es instalable como una PWA (Progressive Web App) y funciona de manera **100 % offline**.

## Características
- **Reinicio de 21 Días**: Calendario interactivo agrupado por semanas. Al hacer clic en un día se muestra el menú detallado (desayuno, almuerzo, cena, opción rápida y preparaciones base).
- **Preparaciones Base**: Recetas paso a paso con checklists persistentes para caldo de huesos, ghee, chucrut, frutos secos activados y yogur de 24 horas.
- **Lista de Compras**: Checklist interactivo persistente por semana.
- **Cambio de Hábitos**: Resumen de los Principios del Método SET y visor de las 6 etapas de la Dieta de Introducción.
- **Buscador de Alimentos**: Consulta instantánea de alimentos permitidos, prohibidos o según la etapa correspondiente, con aliases regionales.

## Stack Tecnológico
- HTML5 Semántico
- CSS3 Vanilla Premium (Responsive y Dark/Light Mode automático)
- JavaScript ES6+
- Service Worker para soporte offline (estrategia Cache-First)
- Web App Manifest para instalación nativa (PWA)

## Uso Local
Para probar la aplicación de manera local con soporte de PWA y Service Workers, debes levantar un servidor web simple (los Service Workers no corren bajo el protocolo `file://`).

Si tienes Python instalado:
```bash
python -m http.server 8000
```
Luego abre en tu navegador: [http://localhost:8000](http://localhost:8000)

## Despliegue en GitHub Pages
Esta aplicación está lista para ser desplegada en GitHub Pages de forma directa:
1. Asegúrate de que el repositorio esté en `https://github.com/Rodrix90/alimentacion-sana.git`.
2. Habilita GitHub Pages en la sección **Settings > Pages** de tu repositorio, seleccionando la rama `main` (o `master`) y la carpeta `/` (root).
3. La aplicación estará disponible en `https://rodrix90.github.io/alimentacion-sana/`.

---

*Aviso de uso personal y educativo. Este material no reemplaza el consejo médico profesional.*
