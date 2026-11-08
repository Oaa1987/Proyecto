import { Link } from 'react-router-dom'
import PaginaLegal from '../components/PaginaLegal'

// Política de privacidad: información de los artículos 13 del RGPD y 11 de la LOPDGDD
export default function Privacidad() {
  return (
    <PaginaLegal titulo="Política de privacidad" actualizada="27/10/2026">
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
          <strong>Email:</strong> <a href="mailto:support@nectara.es">support@nectara.es</a>
        </li>
      </ul>

      <h2>2. Qué datos tratamos</h2>
      <ul>
        <li>
          <strong>Datos de la cuenta:</strong> nombre, email y contraseña. La contraseña se guarda cifrada y
          nadie, tampoco el titular, puede leerla.
        </li>
        <li>
          <strong>Datos de tu actividad apícola:</strong> apiarios (nombre, ubicación y, si quieres, sus
          coordenadas), colmenas, reinas, inspecciones, tratamientos y alimentaciones.
        </li>
        <li>
          <strong>Consultas al asistente:</strong> las preguntas que haces y sus respuestas.
        </li>
      </ul>
      <p>
        Solo pedimos los datos imprescindibles para prestar el servicio. Las coordenadas de los apiarios son
        opcionales.
      </p>

      <h2>3. Para qué y con qué base legal</h2>
      <div className="tabla">
        <table>
          <thead>
            <tr>
              <th scope="col">Finalidad</th>
              <th scope="col">Base legal (artículo 6 del RGPD)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Crear y gestionar tu cuenta y guardar los datos de tus apiarios y colmenas</td>
              <td>Ejecución del contrato: las condiciones que aceptas al registrarte (6.1.b)</td>
            </tr>
            <tr>
              <td>Responder a tus preguntas con el asistente de IA y analizar tus propios datos</td>
              <td>Ejecución del contrato, solo cuando tú usas el asistente (6.1.b)</td>
            </tr>
            <tr>
              <td>
                Responder a las consultas de soporte y a las solicitudes para ejercer tus derechos que envíes
                a support@nectara.es
              </td>
              <td>
                Ejecución del contrato (6.1.b) y, para los derechos, cumplimiento de una obligación legal
                (6.1.c)
              </td>
            </tr>
            <tr>
              <td>
                Proteger el servicio frente a accesos indebidos, por ejemplo limitando los intentos de inicio
                de sesión
              </td>
              <td>Interés legítimo en la seguridad del servicio (6.1.f)</td>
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
        persona. Para responder, Nectara envía al proveedor de IA tu pregunta y los datos apícolas necesarios,{' '}
        <strong>nunca tu nombre ni tu email</strong>. El proveedor, Anthropic, no usa esos datos para entrenar
        sus modelos.
      </p>
      {/* Versión para OpenRouter (la que usa ahora el backend en desarrollo). Revisar antes de
          activarla: con los modelos gratuitos, el proveedor final puede guardar o usar las preguntas
      <p>
        Cuando usas el asistente, estás hablando con un sistema de inteligencia artificial, no con
        una persona. Para responder, Nectara envía tu pregunta y los datos apícolas necesarios,{' '}
        <strong>nunca tu nombre ni tu email</strong>, a OpenRouter, un intermediario que la
        reenvía al modelo de IA que genera la respuesta.
      </p>
      */}

      <h2>5. Quién recibe tus datos</h2>
      <p>
        No cedemos tus datos a terceros salvo obligación legal. Los siguientes proveedores los tratan por
        cuenta de Nectara, como encargados del tratamiento, con un contrato que les obliga a protegerlos:
      </p>
      <div className="tabla">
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
              <td>Anthropic Ireland, Limited</td>
              <td>Servicio de IA del asistente</td>
              <td>Irlanda, como contratante para el Espacio Económico Europeo</td>
            </tr>
            {/* Fila para OpenRouter (sustituiría a la de Anthropic)
            <tr>
              <td>OpenRouter, Inc.</td>
              <td>Intermediario del servicio de IA del asistente</td>
              <td>Estados Unidos (transferencia internacional de datos)</td>
            </tr>
            */}
            <tr>
              <td>OVHcloud</td>
              <td>Dominio y correo de support@nectara.es</td>
              <td>Unión Europea</td>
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
        Mientras tu cuenta exista. Al eliminarla se borran tu cuenta y todos sus apiarios, colmenas, historial
        y consultas. Pueden permanecer en las copias de seguridad hasta que estas se renueven en su ciclo
        habitual, sin que se usen para nada más.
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
        Para cualquier derecho puedes escribir a <a href="mailto:support@nectara.es">support@nectara.es</a>{' '}
        desde el email de tu cuenta. Te responderemos en el plazo máximo de un mes.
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
