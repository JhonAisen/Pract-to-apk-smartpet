<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Routing\Controller as BaseController;
use Endroid\QrCode\Builder\Builder;
use Endroid\QrCode\Writer\PngWriter;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;

class Controller extends BaseController
{
    use AuthorizesRequests, ValidatesRequests;

    public function generateQrCode()
    {
        $qrToken = Str::random(16);
        $qrImagePath = "qrcodes/{$qrToken}.png";
        Storage::disk('public')->makeDirectory('qrcodes');

        $result = Builder::create()
            ->writer(new PngWriter())
            ->data($qrToken)
            ->size(200)
            ->margin(10)
            ->build();

        file_put_contents(storage_path("app/public/{$qrImagePath}"), $result->getString());

        return response()->json([
            'qr_token' => $qrToken,
            'qr_image_url' => url("storage/{$qrImagePath}")
        ]);
    }
}
