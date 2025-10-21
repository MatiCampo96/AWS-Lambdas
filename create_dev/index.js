import { v4 as uuidv4 } from 'uuid';
import AWS from 'aws-sdk';

const dynamo = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = process.env.TABLE_NAME || "plataforma";

export const handler = async (event) => {
  try {
    const body = JSON.parse(event.body);

    const userId = body.userId; // ID del usuario que ya existe
    const nombre = body.nombre;
    const apellido = body.apellido;
    const fecha_nacimiento = body.fecha_nacimiento;
    const rol = body.rol || [];
    const skills = body.skills || [];

    if (!userId || !nombre || !apellido) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "userId, email, nombre y apellido son obligatorios" }),
      };
    }

    // Crear ID del DEV
    const devId = uuidv4();

    // Crear el ítem DEV
    const devItem = {
      PK: `DEV#${devId}`,
      SK: "METADATA",
      nombre,
      apellido,
      fecha_nacimiento,
      rol,
      skills,
      createdAt: new Date().toISOString()
    };

    await dynamo.put({
      TableName: TABLE_NAME,
      Item: devItem,
      ConditionExpression: "attribute_not_exists(PK)"
    }).promise();

    // Actualizar el usuario para vincularlo al DEV
    await dynamo.update({
      TableName: TABLE_NAME,
      Key: {
        PK: `${userId}`,
        SK: "METADATA"
      },
      UpdateExpression: "SET entidad_id = :devId",
      ExpressionAttributeValues: {
        ":devId": `DEV#${devId}`
      },
      ConditionExpression: "attribute_exists(PK)" // asegura que el usuario exista
    }).promise();

    return {
      statusCode: 201,
      body: JSON.stringify({ message: "Desarrollador creado y vinculado al usuario", devId }),
    };

  } catch (error) {
    console.error("Error al crear desarrollador:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Error interno" }),
    };
  }
};
