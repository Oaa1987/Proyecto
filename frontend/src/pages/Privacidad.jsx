import { Link } from 'react-router-dom'
import PaginaLegal from '../components/PaginaLegal'

// Política de privacidad: información de los artículos 13 del RGPD y 11 de la LOPDGDD
export default function Privacidad() {
  return (
    <PaginaLegal titulo="Política de privacidad" actualizada="19/12/2026">
      <p>
        Esta política explica qué datos personales trata Nectara, para qué y cómo puedes ejercer tus derechos,
        según el Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 de Protección de Datos Personales y
        garantía de los derechos digitales (LOPDGDD).
      </p>

      <h2>1. Responsable del tratamiento</h2>
      <ul>
        <li>
          <strong>Responsable:</strong> Omar Álvarez Álvarez, NIF 34.269.414-N
        </li>
        <li>
          <strong>Domicilio:</strong> Rúa Quiroga de Argentina n.º 12, 1.º C, 27320 Quiroga (Lugo)
        </li>
        <li>
          <strong>Email:</strong>{' '}
          <a href="mailto:omaralvarezalvarez87@gmail.com">omaralvarezalvarez87@gmail.com</a>
        </li>
      </ul>

      <h2>2. Qué datos tratamos</h2>
      <ul>
        <li>
          <strong>Datos de la cuenta:</strong> nombre, email (y cuándo lo confirmaste) y contraseña, el tipo
          de cuenta (gratuita o premium) y cuántos usos de MaIA llevas. La contraseña se guarda cifrada y
          nadie, tampoco el titular, puede leerla.
        </li>
        <li>
          <strong>Datos de tu actividad apícola:</strong> apiarios (nombre y, si quieres, una ubicación
          descriptiva), colmenas, reinas, inspecciones, tratamientos y alimentaciones, y el inventario de tu
          material.
        </li>
        <li>
          <strong>Consultas al asistente:</strong> las preguntas que haces y sus respuestas.
        </li>
      </ul>
      <p>
        Solo pedimos los datos imprescindibles para prestar el servicio. No guardamos las coordenadas GPS de
        los apiarios.
      </p>

      <h2>3. Para qué y con qué base legal</h2>
      <div className="tabla" tabIndex={0} role="region" aria-label="Finalidades y base legal">
        <table>
          <thead>
            <tr>
              <th scope="col">Finalidad</th>
              <th scope="col">Base legal (artículo 6 del RGPD)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                Crear y gestionar tu cuenta, enviarte los correos para darte la bienvenida, confirmar tu email
                y recuperar la contraseña, y guardar los datos de tus apiarios, colmenas e inventario
              </td>
              <td>Ejecución del contrato: las condiciones que aceptas al registrarte (6.1.b)</td>
            </tr>
            <tr>
              <td>
                Responder a tus preguntas con el asistente de IA, proponerte tareas y analizar tus propios
                datos
              </td>
              <td>
                Ejecución del contrato, solo cuando tú usas el asistente o enciendes sus tareas automáticas
                (6.1.b)
              </td>
            </tr>
            <tr>
              <td>
                Responder a las consultas de soporte y a las solicitudes para ejercer tus derechos que envíes
                a omaralvarezalvarez87@gmail.com
              </td>
              <td>
                Ejecución del contrato (6.1.b) y, para los derechos, cumplimiento de una obligación legal
                (6.1.c)
              </td>
            </tr>
            <tr>
              <td>
                Proteger el servicio frente a accesos indebidos, por ejemplo limitando los intentos de inicio
                de sesión o pidiendo confirmar el email antes de usar el asistente
              </td>
              <td>Interés legítimo en la seguridad del servicio (6.1.f)</td>
            </tr>
            <tr>
              <td>
                Administrar el servicio: el administrador de Nectara ve el nombre, el email y la fecha de alta
                de las cuentas, y puede eliminar las que incumplan las condiciones de uso
              </td>
              <td>Interés legítimo en el buen funcionamiento y la seguridad del servicio (6.1.f)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        No se toman decisiones automatizadas que produzcan efectos jurídicos sobre ti ni se elaboran perfiles.
        Tus datos no se usan para publicidad.
      </p>

      <h2>4. Asistente de inteligencia artificial</h2>
      <p>
        Cuando usas el asistente, estás hablando con un sistema de inteligencia artificial, no con una
        persona. Para responder, Nectara envía tu pregunta y los datos de tus apiarios y colmenas,{' '}
        <strong>nunca tu nombre, tu email ni la ubicación de tus apiarios</strong>, a OpenRouter, un
        intermediario que la reenvía al modelo de IA que genera la respuesta: Claude Haiku 5.5, de Anthropic.
        No escribas en el asistente datos personales.
      </p>
      <p>
        Si enciendes <strong>Crear tareas automáticamente cada lunes</strong>, Nectara envía esos mismos datos
        (nunca tu nombre, tu email ni la ubicación de tus apiarios) cada lunes a las 7:00, sin que hagas nada,
        para que el asistente te prepare las tareas de la semana. Está apagado de entrada y puedes apagarlo
        cuando quieras en la página del asistente.
      </p>

      <h2>5. Quién recibe tus datos</h2>
      <p>
        No cedemos tus datos a terceros salvo obligación legal. Los siguientes proveedores los tratan por
        cuenta de Nectara, como encargados del tratamiento, con un contrato que les obliga a protegerlos:
      </p>
      <div className="tabla" tabIndex={0} role="region" aria-label="Proveedores que reciben datos">
        <table>
          <thead>
            <tr>
              <th scope="col">Proveedor</th>
              <th scope="col">Servicio</th>
              <th scope="col">Ubicación</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Laravel Cloud</td>
              <td>Alojamiento de la aplicación y de la base de datos</td>
              <td>Fráncfort (Alemania)</td>
            </tr>
            <tr>
              <td>OpenRouter, Inc.</td>
              <td>Intermediario del servicio de IA del asistente</td>
              <td>Estados Unidos (transferencia internacional de datos)</td>
            </tr>
            <tr>
              <td>Anthropic, PBC</td>
              <td>Modelo de IA del asistente (Claude Haiku 5.5)</td>
              <td>Estados Unidos (transferencia internacional de datos)</td>
            </tr>
            <tr>
              <td>Plus Five Five, Inc. (Resend)</td>
              <td>
                Envío de los correos de bienvenida, para confirmar el email y para recuperar la contraseña:
                recibe tu email y el mensaje
              </td>
              <td>Estados Unidos (transferencia internacional de datos)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Si algún proveedor accede a los datos desde fuera del Espacio Económico Europeo, la transferencia se
        ampara en las garantías del capítulo V del RGPD, como las cláusulas contractuales tipo aprobadas por
        la Comisión Europea.
      </p>

      <h2>6. Cuánto tiempo los conservamos</h2>
      <p>
        Mientras tu cuenta exista. Al eliminarla se borran tu cuenta y todos sus apiarios, colmenas,
        historial, inventario y consultas, también lo que quedara por enviar en el dispositivo desde el que la
        eliminas. Pueden permanecer en las copias de seguridad hasta que estas se renueven en su ciclo
        habitual, sin que se usen para nada más.
      </p>
      <p>
        Lo mismo ocurre si el administrador elimina tu cuenta por incumplir las condiciones de uso. De ese
        borrado solo queda anotado en el registro interno qué cuenta se eliminó y cuándo, sin tu nombre ni tu
        email.
      </p>

      <p>
        Si inicias sesión con <strong>Recuérdame en este dispositivo</strong>, tu navegador guarda una copia
        de tus apiarios y colmenas, que se borra al cerrar sesión, y lo que anotas sin conexión, hasta que se
        envía o lo descartas. Está en tu dispositivo y sin cifrar; el detalle, en la{' '}
        <Link to="/cookies">política de cookies</Link>.
      </p>

      <h2>7. Tus derechos</h2>
      <p>Puedes ejercer en cualquier momento estos derechos sobre tus datos:</p>
      <ul>
        <li>
          <strong>Acceso:</strong> desde tu perfil en la aplicación.
        </li>
        <li>
          <strong>Rectificación:</strong> por email.
        </li>
        <li>
          <strong>Supresión:</strong> eliminando tu cuenta desde el perfil.
        </li>
        <li>
          <strong>Portabilidad:</strong> pidiendo tus datos por email.
        </li>
        <li>
          <strong>Oposición y limitación del tratamiento:</strong> por email.
        </li>
      </ul>
      <p>
        Para cualquier derecho puedes escribir a{' '}
        <a href="mailto:omaralvarezalvarez87@gmail.com">omaralvarezalvarez87@gmail.com</a> desde el email de
        tu cuenta. Te responderemos en el plazo máximo de un mes.
      </p>
      <p>
        Si crees que no hemos tratado bien tus datos, puedes reclamar ante la{' '}
        <a href="https://www.aepd.es" target="_blank" rel="noreferrer">
          Agencia Española de Protección de Datos
        </a>{' '}
        (C/ Jorge Juan 6, 28001 Madrid).
      </p>

      <h2>8. Seguridad</h2>
      <ul>
        <li>Toda la comunicación con Nectara va cifrada por HTTPS.</li>
        <li>Las contraseñas se guardan cifradas con bcrypt.</li>
        <li>Cada usuario solo puede ver y modificar sus propios datos.</li>
        <li>
          El administrador solo ve el nombre, el email, la fecha de alta, el tipo de cuenta y los usos de MaIA
          de cada cuenta, nunca sus apiarios, colmenas, inventario ni consultas al asistente, y confirma con
          su contraseña antes de eliminar una cuenta.
        </li>
        <li>El inicio de sesión limita los intentos para frenar ataques.</li>
      </ul>

      <h2>9. Edad mínima</h2>
      <p>
        Para registrarte necesitas tener al menos 14 años, la edad a partir de la cual la LOPDGDD permite
        consentir el tratamiento de los propios datos.
      </p>

      <h2>10. Cambios en esta política</h2>
      <p>
        Si esta política cambia de forma importante, te avisaremos en la aplicación o por email. El
        almacenamiento en tu navegador se explica en la <Link to="/cookies">política de cookies</Link>.
      </p>
    </PaginaLegal>
  )
}
