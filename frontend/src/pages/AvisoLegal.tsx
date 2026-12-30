import { Link } from 'react-router-dom'
import PaginaLegal from '../components/PaginaLegal'

// Aviso legal exigido por el artículo 10 de la LSSI-CE
export default function AvisoLegal() {
  return (
    <PaginaLegal titulo="Aviso legal y condiciones de uso" actualizada="17/11/2026">
      <h2>1. Titular de la web</h2>
      <p>
        En cumplimiento del artículo 10 de la Ley 34/2002, de Servicios de la Sociedad de la Información y de
        Comercio Electrónico (LSSI-CE), estos son los datos del titular de nectara.es:
      </p>
      <ul>
        <li>
          <strong>Titular:</strong> Omar Álvarez Álvarez
        </li>
        <li>
          <strong>NIF:</strong> 34.269.414-N
        </li>
        <li>
          <strong>Domicilio:</strong> Rúa Quiroga de Argentina n.º 12, 1.º C, 27320 Quiroga (Lugo)
        </li>
        <li>
          <strong>Email de contacto:</strong>{' '}
          <a href="mailto:omaralvarezalvarez87@gmail.com">omaralvarezalvarez87@gmail.com</a>
        </li>
      </ul>

      <h2>2. Objeto</h2>
      <p>
        Nectara es una aplicación web para que los apicultores gestionen sus apiarios y colmenas: reinas,
        inspecciones, tratamientos y alimentaciones, con un historial por colmena y un asistente de
        inteligencia artificial que responde a dudas de apicultura.
      </p>

      <h2>3. Condiciones de uso</h2>
      <ul>
        <li>Para usar la aplicación hay que crear una cuenta y tener al menos 14 años.</li>
        <li>
          Eres responsable de que los datos que introduces sean veraces y de guardar tu contraseña en secreto.
        </li>
        <li>
          No está permitido usar Nectara con fines ilícitos, intentar acceder a cuentas o datos de otras
          personas ni realizar acciones que dañen o sobrecarguen el servicio.
        </li>
        <li>El titular puede bloquear o eliminar las cuentas que incumplan estas condiciones.</li>
        <li>El uso de Nectara es gratuito y no incluye pagos ni suscripciones.</li>
        <li>
          Hay dos tipos de cuenta. La <strong>gratuita</strong>, con la que empiezan todas, permite 1 apiario
          y 20 colmenas e incluye 10 usos de prueba de MaIA (cada pregunta, cada petición de tareas y cada
          lista automática de los lunes gasta uno). La <strong>premium</strong> no tiene esos límites. El paso
          a premium lo decide el administrador y, de momento, no tiene ningún coste.
        </li>
        <li>
          Puedes darte de baja cuando quieras desde Perfil → Editar perfil → Eliminar mi cuenta: se borran tu
          cuenta, tus apiarios, colmenas, historiales y consultas a MaIA, y no se pueden recuperar.
        </li>
        <li>
          Si estas condiciones cambian, se publicará la nueva versión con su fecha y, si el cambio es
          importante, se avisará por email.
        </li>
      </ul>

      <h2>4. Asistente de inteligencia artificial</h2>
      <p>
        Las respuestas del asistente las genera un sistema de inteligencia artificial y son{' '}
        <strong>orientativas</strong>. Pueden contener errores y no sustituyen el criterio de un veterinario
        ni de un técnico apícola, en especial sobre enfermedades y tratamientos.
      </p>

      <h2>5. Registro de tratamientos</h2>
      <p>
        Nectara ayuda a llevar el registro de los tratamientos veterinarios aplicados a las colmenas, pero el
        responsable de ese registro ante la Administración, según el artículo 108 del Reglamento (UE) 2019/6,
        sigue siendo el apicultor.
      </p>

      <h2>6. Limitación de responsabilidad</h2>
      <p>
        El titular trabaja para que la aplicación funcione de forma correcta y continua, pero no garantiza que
        no haya interrupciones o errores. No se hace responsable de los daños derivados de decisiones tomadas
        a partir de la información de la aplicación o de las respuestas del asistente, ni de un uso contrario
        a estas condiciones.
      </p>

      <h2>7. Propiedad intelectual</h2>
      <p>
        El nombre, el logotipo, el diseño y el código de Nectara pertenecen a su titular. No se pueden copiar
        ni distribuir sin su permiso. Los datos que introduces en la aplicación son tuyos y puedes exportarlos
        o borrarlos cuando quieras.
      </p>

      <h2>8. Protección de datos y cookies</h2>
      <p>
        El tratamiento de tus datos personales se explica en la{' '}
        <Link to="/privacidad">política de privacidad</Link>, y el almacenamiento en tu navegador, en la{' '}
        <Link to="/cookies">política de cookies</Link>.
      </p>

      <h2>9. Legislación aplicable</h2>
      <p>
        Estas condiciones se rigen por la legislación española. Si eres consumidor, para cualquier conflicto
        serán competentes los juzgados de tu domicilio.
      </p>
    </PaginaLegal>
  )
}
