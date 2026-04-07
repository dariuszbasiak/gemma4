import {
    AutoProcessor,
    Gemma4ForConditionalGeneration,
    TextStreamer,
    load_image,
    type ProgressCallback,
} from "@huggingface/transformers";

const model_id = "onnx-community/gemma-4-E4B-it-ONNX";

class MyGemma {
    static instance: any = null;

    static async getInstance(progress_callback: ProgressCallback) {
        if (this.instance === null) {
            let processor = await AutoProcessor.from_pretrained(model_id);
            let model = await Gemma4ForConditionalGeneration.from_pretrained(model_id, {
                dtype: "q4f16",
                device: "webgpu",
                progress_callback,
            });
            this.instance = { processor, model };
        }
        return this.instance;
    }
}

self.addEventListener("message", async (e: MessageEvent) => {
    const { action, payload } = e.data;

    if (action === "load") {
        try {
            await MyGemma.getInstance((info: any) => {
                if (info.status === "progress_total" || info.status === "init" || info.status === "download" || info.status === "done" ) {
                    self.postMessage({ type: "progress", data: info });
                }
            });
            self.postMessage({ type: "ready" });
        } catch (err: any) {
            self.postMessage({ type: "error", error: err.message });
        }
    } else if (action === "generate") {
        try {
            const { processor, model } = await MyGemma.getInstance(() => {});

            let messages = payload?.messages;
            if (!messages) {
                const content: any[] = [];
                if (payload?.imageUrl) {
                    content.push({ type: "image" });
                }
                if (payload?.audio) {
                    content.push({ type: "audio" });
                }
                if (payload?.text) {
                    content.push({ type: "text", text: payload.text });
                }
                messages = [
                    {
                        role: "user",
                        content: content.length > 0 ? content : [{ type: "text", text: "Hello" }],
                    },
                ];
            }

            const prompt = processor.apply_chat_template(messages, {
                enable_thinking: false,
                add_generation_prompt: true,
            });

            // Prepare inputs
            let image = null;
            if (payload?.imageUrl) {
                image = await load_image(payload.imageUrl);
            }
            const audio = payload?.audio || null;
            
            const inputs = await processor(prompt, image, audio, {
                add_special_tokens: false,
            });

            const streamer = new TextStreamer(processor.tokenizer, {
                skip_prompt: true,
                skip_special_tokens: false,
                callback_function: (text: string) => {
                    self.postMessage({ type: "stream", text });
                },
            });

            self.postMessage({ type: "start_generating" });

            const outputs = await model.generate({
                ...inputs,
                max_new_tokens: 4096,
                do_sample: false,
                streamer,
            });

            const decoded = processor.batch_decode(
                outputs.slice(null, [inputs.input_ids.dims.at(-1), null]),
                { skip_special_tokens: true },
            );

            self.postMessage({ type: "complete", output: decoded[0] });

        } catch (err: any) {
            self.postMessage({ type: "error", error: err.message });
        }
    }
});
