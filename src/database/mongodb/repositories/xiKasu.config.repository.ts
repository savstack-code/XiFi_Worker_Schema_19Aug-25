import XiKasuConfig from "../models/XiKasuConfig.model";
export class XiKasuConfigRepository {

    findByCategory = (category: string) => {
        return XiKasuConfig.findOne({ category: category }).select("id code description status xiKasuTokens category bandwidth");
    };
}