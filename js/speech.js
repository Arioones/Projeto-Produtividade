/**
 * Foco & Rotina V3 - Reconhecimento de Voz Nativo (Web Speech API - pt-BR)
 */

const ERROR_MESSAGES = {
  'not-allowed': 'Permissão do microfone negada. Libere o microfone no navegador.',
  'service-not-allowed': 'Serviço de voz bloqueado pelo navegador.',
  'no-speech': 'Não ouvi nenhum item. Tente falar mais perto do microfone.',
  'audio-capture': 'Nenhum microfone encontrado neste dispositivo.',
  'network': 'Reconhecimento de voz requer conexão com a internet.',
  'aborted': ''
};

export function createSpeechRecognizer() {
  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition || null
      : null;

  let recognition = null;
  let listening = false;
  let finalTranscript = '';
  let latestTranscript = '';
  let hadError = false;

  return {
    isSupported() {
      return Boolean(SpeechRecognitionCtor);
    },

    isListening() {
      return listening;
    },

    start({ onStart, onInterim, onFinal, onError, onEnd } = {}) {
      if (!SpeechRecognitionCtor) {
        onError?.('Seu navegador não suporta ditado por voz. Use Chrome, Edge ou Safari.');
        return;
      }

      if (listening && recognition) {
        try {
          recognition.stop();
        } catch {
          // Ignora
        }
      }

      finalTranscript = '';
      latestTranscript = '';
      hadError = false;

      recognition = new SpeechRecognitionCtor();
      recognition.lang = 'pt-BR';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        listening = true;
        onStart?.();
      };

      recognition.onresult = event => {
        let finalPart = '';
        let interimPart = '';
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = (result[0]?.transcript || '').trim();
          if (!text) continue;
          if (result.isFinal) {
            finalPart += (finalPart ? ' ' : '') + text;
          } else {
            interimPart += (interimPart ? ' ' : '') + text;
          }
        }
        finalTranscript = finalPart;
        latestTranscript = [finalPart, interimPart].filter(Boolean).join(' ');
        if (latestTranscript) onInterim?.(latestTranscript);
      };

      recognition.onerror = event => {
        hadError = true;
        const msg = Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, event.error)
          ? ERROR_MESSAGES[event.error]
          : 'Erro ao capturar áudio. Tente novamente.';
        if (msg) onError?.(msg);
      };

      recognition.onend = () => {
        listening = false;
        const transcript = (finalTranscript || latestTranscript).trim();
        const endedWithError = hadError;
        recognition = null;
        if (transcript) {
          onFinal?.(transcript);
        } else if (!endedWithError) {
          onError?.('Não consegui entender o áudio. Fale mais perto do microfone e tente novamente.');
        }
        onEnd?.(transcript);
      };

      try {
        recognition.start();
      } catch {
        listening = false;
        recognition = null;
        onError?.('Não foi possível iniciar o microfone. Tente novamente.');
      }
    },

    stop() {
      if (recognition && listening) {
        try {
          recognition.stop();
        } catch {
          // Ignora
        }
      }
    }
  };
}
