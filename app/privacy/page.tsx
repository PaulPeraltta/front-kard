import Link from "next/link";
import AppHeader from "@/components/AppHeader";

export const metadata = {
  title: "Política de Privacidad — Kard",
  description: "Cómo Kard recopila, usa y protege tu información personal.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">

      <AppHeader />

      <main className="max-w-3xl mx-auto w-full px-6 py-10">

        <Link href="/" className="inline-flex items-center gap-1.5 text-slate-400 text-sm font-bold mb-8 hover:text-slate-600 transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          Volver
        </Link>

        <h1 className="text-3xl font-black text-slate-800 mb-2">Política de Privacidad</h1>
        <p className="text-slate-400 text-sm font-bold mb-10">Última actualización: mayo de 2026</p>

        <div className="flex flex-col gap-8 text-slate-600 text-sm leading-relaxed">

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">1. Quiénes somos</h2>
            <p>
              Kard es una aplicación de gestión de resúmenes de tarjetas de crédito.
              Nuestro servicio está disponible en <strong>app.kard.fi</strong> y permite a los usuarios organizar,
              visualizar y hacer seguimiento de sus gastos y vencimientos bancarios.
            </p>
            <p className="mt-2">
              Para consultas sobre privacidad podés contactarnos en: <strong>privacidad@kard.fi</strong>
            </p>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">2. Información que recopilamos</h2>
            <ul className="list-disc list-inside space-y-2">
              <li><strong>Datos de cuenta:</strong> nombre, dirección de email y foto de perfil (provistos por Google al iniciar sesión con OAuth).</li>
              <li><strong>DNI:</strong> opcional, usado exclusivamente para desencriptar resúmenes bancarios protegidos con contraseña.</li>
              <li><strong>Resúmenes bancarios (PDFs):</strong> los archivos que subís o que Kard detecta en tu Gmail. Se procesan para extraer montos, fechas y consumos, y luego se eliminan del servidor.</li>
              <li><strong>Datos financieros extraídos:</strong> banco, montos, vencimientos, consumos y fechas de pago. Se almacenan en nuestra base de datos para mostrarte la información en la app.</li>
              <li><strong>Datos de uso:</strong> registros de acceso y errores para diagnóstico técnico.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">3. Acceso a Gmail</h2>
            <p>
              Si conectás tu cuenta de Gmail, Kard solicita permiso de <strong>solo lectura</strong> para escanear tu bandeja de entrada
              en busca de resúmenes bancarios. Específicamente:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-2">
              <li>Kard <strong>solo lee</strong> correos que identifica como resúmenes de bancos.</li>
              <li>Kard <strong>nunca escribe, envía ni elimina</strong> correos.</li>
              <li>Kard <strong>no accede</strong> a correos personales, fotos, Drive ni ningún otro servicio de Google.</li>
              <li>Podés revocar el acceso en cualquier momento desde tu perfil en Kard o desde <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="text-[#090957] underline">myaccount.google.com/permissions</a>.</li>
            </ul>
            <p className="mt-2">
              El uso de la API de Gmail cumple con la{" "}
              <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="text-[#090957] underline">
                Política de datos de usuario de Google API Services
              </a>{" "}
              incluyendo los requisitos de uso limitado.
            </p>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">4. Cómo usamos tu información</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>Mostrarte tus resúmenes, vencimientos y consumos organizados en la app.</li>
              <li>Enviarte alertas de vencimientos próximos.</li>
              <li>Mejorar el servicio con datos agregados y anónimos.</li>
              <li>Responderte si nos enviás feedback o soporte.</li>
            </ul>
            <p className="mt-2"><strong>No vendemos ni compartimos tu información personal con terceros para fines publicitarios.</strong></p>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">5. Terceros que procesan tu información</h2>
            <ul className="list-disc list-inside space-y-2">
              <li><strong>OpenAI:</strong> los PDFs de resúmenes se envían a la API de OpenAI para extraer datos estructurados. OpenAI procesa el contenido pero no lo usa para entrenar modelos según su política de API. <a href="https://openai.com/policies/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-[#090957] underline">Política de privacidad de OpenAI.</a></li>
              <li><strong>Google OAuth / Gmail API:</strong> para autenticación e importación de resúmenes.</li>
              <li><strong>Supabase:</strong> base de datos donde se almacena tu información. Servidores en AWS São Paulo. <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" className="text-[#090957] underline">Política de privacidad de Supabase.</a></li>
              <li><strong>Render:</strong> infraestructura donde corre el servidor de Kard.</li>
              <li><strong>Resend:</strong> servicio de envío de emails transaccionales (verificación de cuenta).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">6. Retención de datos</h2>
            <p>
              Tus datos se conservan mientras mantengas una cuenta activa en Kard.
              Los PDFs subidos se eliminan de nuestros servidores inmediatamente después de ser procesados.
              Si eliminás tu cuenta, tus datos son eliminados dentro de los 30 días siguientes.
            </p>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">7. Tus derechos</h2>
            <p>De acuerdo con la Ley 25.326 de Protección de Datos Personales de Argentina, tenés derecho a:</p>
            <ul className="list-disc list-inside space-y-2 mt-2">
              <li><strong>Acceder</strong> a los datos personales que tenemos sobre vos.</li>
              <li><strong>Rectificar</strong> datos incorrectos o desactualizados.</li>
              <li><strong>Eliminar</strong> tu cuenta y todos tus datos.</li>
              <li><strong>Oponerte</strong> al procesamiento de tus datos.</li>
            </ul>
            <p className="mt-2">
              Para ejercer estos derechos escribinos a <strong>privacidad@kard.fi</strong>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">8. Seguridad</h2>
            <p>
              Toda la comunicación entre tu dispositivo y Kard está encriptada con HTTPS/TLS.
              Las contraseñas se almacenan usando hashing seguro (bcrypt). Los tokens de acceso a Gmail
              se guardan encriptados y solo se usan para el escaneo autorizado por vos.
            </p>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">9. Cambios a esta política</h2>
            <p>
              Si realizamos cambios importantes, te notificaremos por email o mediante un aviso en la app
              al menos 15 días antes de que entren en vigor.
            </p>
          </section>

          <section>
            <h2 className="text-base font-black text-slate-800 mb-3">10. Contacto</h2>
            <p>
              Para cualquier consulta sobre esta política o el manejo de tus datos:
            </p>
            <p className="mt-1"><strong>Email:</strong> privacidad@kard.fi</p>
            <p><strong>Formulario:</strong> <Link href="/feedback" className="text-[#090957] underline">app.kard.fi/feedback</Link></p>
          </section>

        </div>
      </main>


    </div>
  );
}
