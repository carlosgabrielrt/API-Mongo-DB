/* import OpenAI from "openai"; */
import express from 'express';
import connection from './db.js';

/* app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
}); */

/* const client = new OpenAI({
  apiKey: "SUA_CHAVE_AQUI"
}); */

const app = express();
const PORT = 3000;
const COLLECTION = 'pesquisa';

app.use(express.static('./'));

/* async function chatgptResponse(question, message) {
  return client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: `pergunta: ${question} - resposta: ${message} - considerando essa pergunta e resposta retorne metricas relacionada ao conteudo em formato de json a seguir critérios
pesos iguais
conversão qualitativa → numérica
resultados calculados
{
  "escala": {
    "0": "Ruim",
    "1": "Muito ruim",
    "2": "Regular",
    "3": "Mediano",
    "4": "Bom",
    "5": "Excelente"
  },
  "metricas": {
    "central_atendimento": {
      "criterios": {
        "eficiencia": { "valor": 3, "peso": 1 },
        "qualidade": { "valor": 2, "peso": 1 },
        "agilidade": { "valor": 1, "peso": 1 }
      },
      "media": 2.0,
      "classificacao": "Regular"
    },
    "ensino": {
      "criterios": {
        "professores": { "valor": 4, "peso": 1 },
        "estrutura": { "valor": 5, "peso": 1 },
        "conteudo": { "valor": 4, "peso": 1 }
      },
      "media": 4.33,
      "classificacao": "Excelente"
    }
  },
  "indicador_geral": {
    "media_geral": 3.17,
    "classificacao": "Bom"
  }
}
Retorne apenas o JSON, sem texto adicional.`
      }
    ]
  }); */

  async function chatgptResponse(question, message) {
  // Retorno falso simulando a OpenAI
  return {
    choices: [{
      message: {
        content: JSON.stringify({
          escala: {
            "0": "Ruim", "1": "Muito ruim", "2": "Regular",
            "3": "Mediano", "4": "Bom", "5": "Excelente"
          },
          metricas: {
            central_atendimento: {
              criterios: {
                eficiencia: { valor: 4, peso: 1 },
                qualidade:  { valor: 3, peso: 1 },
                agilidade:  { valor: 2, peso: 1 }
              },
              media: 3.0,
              classificacao: "Mediano"
            }
          },
          indicador_geral: {
            media_geral: 3.0,
            classificacao: "Mediano"
          }
        })
      }
    }]
  };
}


app.get('/usuarios', async (req, res) => {
  try {
    const db = await connection.getDb();
    const docs = await db.collection(COLLECTION).find({}).toArray();

    await Promise.all(docs.map(async (doc) => {
      if (!doc.metricas) {
        const response = await chatgptResponse(doc.question, doc.message);
        const text = response.choices[0].message.content;
        const responseChatgpt = JSON.parse(text);
        await db.collection(COLLECTION).updateOne(
          { _id: doc._id },
          { $set: { metricas: responseChatgpt } }
        );
        doc.metricas = responseChatgpt;
      }
    }));

    res.json({ total: docs.length, dados: docs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: err.message });
  }
});

app.get('/relatorio/criterios', async (req, res) => {
  try {
    const db = await connection.getDb();
    const docs = await db.collection('pesquisa').aggregate([
      {
        $group: {
          _id: null,
          total_respostas: { $sum: 1 },
          eficiencia_media: { $avg: "$metricas.metricas.central_atendimento.criterios.eficiencia.valor" },
          qualidade_media: { $avg: "$metricas.metricas.central_atendimento.criterios.qualidade.valor" },
          agilidade_media: { $avg: "$metricas.metricas.central_atendimento.criterios.agilidade.valor" }
        }
      },
      {
        $project: {
          _id: 0,
          total_respostas: 1,
          eficiencia_media: { $round: ["$eficiencia_media", 2] },
          qualidade_media: { $round: ["$qualidade_media", 2] },
          agilidade_media: { $round: ["$agilidade_media", 2] }
        }
      }
    ]).toArray();

    res.json(docs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});