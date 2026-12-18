{{-- Colores de Nectara encima del tema de correo de Laravel. Es CSS: Laravel lo copia en cada etiqueta, porque
     muchos programas de correo ignoran las hojas de estilo --}}
@include('mail::themes.default')

body, .wrapper, .body {
    background-color: #fcf6e4;
}

h1, .header a {
    color: #2a3737;
}

p, li {
    color: #2a3737;
}

.header a {
    font-size: 26px;
}

.inner-body {
    border-color: #d9d3c2;
    border-radius: 12px;
    border-top: 6px solid #feb520;
}

.inner-body a {
    color: #8a5a00;
}

.inner-body a.button-primary {
    background-color: #feb520;
    border-color: #feb520;
    border-radius: 8px;
    color: #2a3737;
    font-weight: bold;
}

.subcopy p, .footer p {
    color: #5b6b6b;
}
