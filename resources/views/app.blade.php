<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Aboud Perfumes</title>
    <link rel="icon" type="image/png" href="{{ asset('images/aboud-logo.png') }}">
    <script>try{if(localStorage.getItem('aboud-theme')==='light')document.documentElement.setAttribute('data-theme','light')}catch(e){}</script>
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
</head>
<body>
    @inertia
</body>
</html>
