import { Link } from 'react-router-dom'
import PaginaLegal from '../components/PaginaLegal'

// Política de cookies (artículo 22.2 de la LSSI-CE)
export default function Cookies() {
  return (
    <PaginaLegal titulo="Política de cookies" actualizada="18/12/2026">
      <p>
        <strong>Nectara no usa cookies de análisis, de publicidad ni de terceros.</strong> Por eso no verás
        ningún aviso para aceptarlas.
      </p>

      <h2>1. Qué es el almacenamiento en el navegador</h2>
      <p>
        Las cookies y el almacenamiento del navegador (<code>sessionStorage</code>, <code>localStorage</code>{' '}
        y la caché) son datos que una web guarda en tu navegador. El artículo 22.2 de la Ley 34/2002 (LSSI-CE)
        obliga a informar de ellos y a pedir consentimiento, salvo cuando son estrictamente necesarios para
        prestar el servicio que has pedido.
      </p>

      <h2>2. Qué guarda Nectara</h2>
      <p>
        Solo lo necesario para mantener tu sesión iniciada y para que la aplicación funcione sin conexión:
      </p>
      <div className="tabla" tabIndex={0} role="region" aria-label="Datos que guarda Nectara en el navegador">
        <table>
          <thead>
            <tr>
              <th scope="col">Nombre</th>
              <th scope="col">Tipo</th>
              <th scope="col">Para qué sirve</th>
              <th scope="col">Duración</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>token</code>
              </td>
              <td>sessionStorage, propio</td>
              <td>Identifica tu sesión ante el servidor</td>
              <td>Hasta cerrar la pestaña o la sesión, y como mucho 8 horas</td>
            </tr>
            <tr>
              <td>
                <code>user</code>
              </td>
              <td>sessionStorage, propio</td>
              <td>Recuerda tu nombre y email para mostrarlos en pantalla</td>
              <td>Hasta cerrar la pestaña o la sesión</td>
            </tr>
            <tr>
              <td>
                <code>nectara-app</code>
              </td>
              <td>Caché, propia</td>
              <td>
                Los archivos de la aplicación (pantallas, imágenes y letra), para abrirla sin conexión. No
                contiene datos tuyos
              </td>
              <td>Hasta la siguiente versión o hasta que la borres</td>
            </tr>
            <tr>
              <td>
                <code>nectara-datos</code>
              </td>
              <td>Caché, propia; solo con «Recuérdame»</td>
              <td>
                Copia de tus apiarios, colmenas y sus historiales, para verlos sin conexión. Se actualiza al
                usar la aplicación
              </td>
              <td>Hasta cerrar la sesión</td>
            </tr>
            <tr>
              <td>
                <code>pendientes</code>
              </td>
              <td>localStorage, propio; solo con «Recuérdame»</td>
              <td>
                Las revisiones, tratamientos y alimentaciones que anotas sin conexión, para enviarlos después
              </td>
              <td>Hasta que se envían, los descartas o eliminas tu cuenta, aunque cierres la sesión</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Si al iniciar sesión marcas <strong>Recuérdame en este dispositivo</strong>, esos mismos dos datos (
        <code>token</code> y <code>user</code>) se guardan en <code>localStorage</code> en vez de en{' '}
        <code>sessionStorage</code>, para que no tengas que volver a entrar al abrir el navegador. Se borran
        al cerrar sesión, y la sesión caduca a los 30 días.
      </p>
      <p>
        Además se guarda tu email (<code>email</code>, en <code>localStorage</code>) para que aparezca ya
        escrito la próxima vez que inicies sesión. Este dato se mantiene aunque cierres sesión, y se borra
        cuando inicias sesión con la casilla desmarcada.
      </p>
      <p>
        La copia de tus datos y lo pendiente de enviar se guardan <strong>sin cifrar</strong>: quien pueda
        usar tu navegador podría leerlos. No marques la casilla en un equipo compartido.
      </p>
      <p>
        Es almacenamiento técnico y necesario, así que está exento de consentimiento. Sin él no podrías
        mantener la sesión iniciada ni trabajar sin conexión.
      </p>
      <p>
        Las fuentes de letra se sirven desde el propio servidor de Nectara, así que tu navegador no se conecta
        a servicios externos como Google Fonts.
      </p>

      <h2>3. Cómo borrarlo</h2>
      <p>
        Los datos de la sesión y la copia de tus datos se borran solos al cerrar sesión o, si no marcaste
        «Recuérdame», al cerrar la pestaña. También puedes borrarlo todo en cualquier momento desde la
        configuración de tu navegador, en el apartado de privacidad o de datos de sitios web; en ese caso
        tendrás que volver a iniciar sesión y perderás lo que anotaste sin conexión y aún no se haya enviado.
      </p>

      <h2>4. Cambios</h2>
      <p>
        Si en el futuro Nectara añade cookies que no sean necesarias, por ejemplo de análisis, te pedirá tu
        consentimiento antes de usarlas y actualizará esta política.
      </p>
      <p>
        Para saber cómo tratamos tus datos personales, consulta la{' '}
        <Link to="/privacidad">política de privacidad</Link>.
      </p>
    </PaginaLegal>
  )
}
