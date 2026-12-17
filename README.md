# 🎄 Nochebuena 3D · Casita y Árbol Interactivo

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?style=for-the-badge&logo=github&logoColor=white)

Una experiencia navideña interactiva en **3D (360°)** construida con **Three.js**, diseñada para funcionar 100% en el navegador sin necesidad de backend ni base de datos.

🔗 **Demo en vivo:** [https://opi09-desig.github.io/nochebuena-vault/](https://opi09-desig.github.io/nochebuena-vault/)

---

## ✨ Características principales

- **Escena 3D interactiva 360°:** rota, acerca y explora la casita, el árbol y la nieve cayendo en tiempo real desde móvil o computadora.
- **Vista interior y exterior:** entra a la casita con un clic para ver el árbol adentro, la chimenea encendida, la alfombra y todos los regalos colocados.
- **Personalización completa:** cambia el título de tu escena, el color del árbol, las paredes, el techo y enciende o apaga las luces.
- **Regalos, adornos y plantas en 3D:**
  - **Regalos:** elige la forma (*cubo, plano o alto*), color de la caja y color del moño.
  - **Adornos para el árbol:** esferas, galletitas, bastones y cartas.
  - **Plantas:** flores de nochebuena en maceta alrededor de la casita.
- **100% anónimo y sorpresa:** los mensajes permanecen sellados hasta el **25 de diciembre** (sin listas públicas ni nombres visibles).
- **Compartir nativo sin servidor:** guarda el estado completo de la escena codificado en la URL (`#data=...`) y abre el menú nativo para compartir directo en WhatsApp, Facebook o redes sociales.

---

## 🛠️ Tecnologías utilizadas

- **HTML5 & CSS3** (interfaz *glassmorphism* adaptable a dispositivos móviles).
- **JavaScript (ES Modules)** sin frameworks pesados.
- **Three.js** + `OrbitControls` y `Raycaster` para renderizado 3D e interacción táctil/mouse.
- **Web Share API** y `localStorage` para persistencia y enlaces compartibles.

---

## 📁 Estructura del proyecto

```text
nochebuena-vault/
├── index.html   # Estructura principal, modales y metadatos Open Graph
├── style.css    # Estilos responsivos y tema nocturno
├── app.js       # Escena 3D (Three.js), lógica de regalos y compartir
└── README.md    # Documentación del proyecto
