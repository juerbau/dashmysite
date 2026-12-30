import { createUserSchema } from "./create-user-schema.js";
import { userIdSchema } from "./user-id-schema.js";

export const updateUserNameSchema = createUserSchema
    .pick({ name: true })
    .extend({
        userId: userIdSchema
    });